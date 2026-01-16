const express = require("express");
const { RedisManager, connectRedis } = require("../redis");
const { users } = require("../store");
const { json } = require("stream/consumers");
const config = require("./constants.d");
const app = express();
app.use(express.json());
const PORT = 3000 || process.env.PORT;

// init redis
const redisClient = connectRedis();
const redisManager = new RedisManager();

let dbHits = 0;
let cacheHits = 0;
let staleHits = 0;

// setInterval(() => {
//   console.log({ dbHits, cacheHits, staleHits });
// }, 5000);

app.get("/user/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  console.log("some request came to the server");
  try {
    const user = await redisManager.get(config.cachekey(id));
    if (user) {
      return res.status(200).json({
        source: "cache",
        data: user,
      });
    }

    // fetcht the data from db and add into the redis cache
    // here if user is not in redis then fetch it from db but make sure add lock on that rows so that new req with cache miss cant add the load on db
    // once db read done then add immediately in redis cache so that you cant geta sudden spike/load on db

    /**
         * On cache miss, many requests hit DB at the same time.
           We want to prevent DB overload by ensuring only ONE request fetches from DB, others wait or reuse result.
           On cache miss, we use a Redis distributed lock (SET NX EX) to ensure only one request fetches from DB. Others retry briefly or serve stale data. This prevents cache stampede, avoids DB row locks, and scales horizontally.”
    */
    /** create a redis pipeline if data does not exist in redis {
     *  set stale data and cache data
     * and also add redis mutex lock with ttl and also add retry mechanism for those who come at the same time (RACE CONDITIONS),
     * and if retry is exhausted then add a logic to send stale data instead of waiting there for long time
     *
     * }
     */

    // add lock
    const lock = await redisManager.addLock(config.lockKey(id));
    // check if lock?
    if (lock) {
      try {
        // aagain check whether data is present or not
        const data = await redisManager.get(config.cachekey(id));
        if (data) {
          return res.status(200).json({
            source: "cache",
            data: data,
          });
        }
        // if not then insert into db
        const userFromDb = users.find((u) => u.id === id);
        if (!userFromDb) {
          return res.status(404).json({
            source: "db",
            message: "User not found",
          });
        }

        // else store the data in redis cache and return the response
        await redisManager.set(
          config.cachekey(id),
          config.staleKey(id),
          userFromDb
        );
        // at this time we need to

        return res.status(200).json({
          source: "db",
          data: userFromDb,
        });
      } finally {
        // release the lock
        await redisManager.releaseLock(config.lockKey(id));
        console.log("lock released");
      }
    }
    // for those who is waiting
    for (let i = 1; i <= config.MAX_RETRIES; i++) {
      const resData = await redisManager.sleep(i * 200);
      // check redis has data
      const data = await redisManager.get(config.cachekey(id));
      if (data) {
        return res.status(200).json({
          source: "cache",
          data,
        });
      }
    }
    const staledata = await redisManager.get(config.staleKey(id));
    if (staledata) {
      return res.status(200).json({
        source: "cache db",
        data: staledata,
      });
    }
    // do not fetch from db  at this stage
    /**
     * DB fallback after cache miss and lock contention is avoided in production systems because it reintroduces stampede risk. Instead, systems prefer stale responses or controlled degradation.
     * Never let your worst failure path hit your most expensive resource.
     */

    return res.status(503).json({
      message: "Service temporarily unavailable",
    });
  } catch (error) {
    console.error("Error fetching user:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
});

/**
 * lets create a industry level redis code
 */
app.get("/users/:uid", async (req, res) => {
  try {
    // import stale time , retry times ,

    //  await redisClient.
    const id = parseInt(req.params.uid);
    const data = users.find((u) => u.id === id);
    if (!data) {
      return res.status(404).json({
        success: false,
      });
    }
    console.log("data recieved");
    return res.status(200).json({
      data,
    });
  } catch (error) {
    if (error.status) {
      res.status(error.status).json({
        message: error.message,
        success: false,
      });
    }
    return res.status(500).json({
      message: "Something went wrong",
      success: false,
    });
  }
});

// insert data in db and afte this eventually once user try to fetch the data we will add that data into redis cache
app.post("/users", (req, res) => {
  try {
    const { name, email } = req.body;
    //check email exsit ?
    const existingUser = users.find((u) => u.email === email);
    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
        success: false,
      });
    }
    const newUser = {
      id: users.length + 1,
      name,
      email,
    };

    // here if user is not present  at this time you need to add data in db
    users.push(newUser);
    return res.status(201).json({
      message: "User created successfully",
      data: newUser,
    });
  } catch (error) {
    console.error("Error inserting user:", error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
