# Lets talk about Redis-Cache

- what is redis?
   - it is nothing but a data structure that is used to store a data .
   - there are so many types of ds exist in redis : example `key:value`, etc
- what is redis -cache ?
   - it is use to store a data in `key:value` format.
   - it is use to reduce the load from actual db 
   - it is use to reduce the latency of an api 
   - it`s store the data for sort span.
   - it`s store the data in In-Memory(RAM).
- How to use this redis-cache?
   - there are multiple ways to use
   - one of the easiest way is to use docker image
   - i have already created a docker image inside this project ( without auth-password) , you can also follow the same.
   - if you are not using docker compose , you can go to the official docs (redis) and copy the command to pull the latest/stable image of redis and pull it and then run it using docker run command.
   - once it is running (on port no 6379) , then you can use redis on your application.

- How to use redis in backend service?
   - i am using express js (nodejs framework) to write  backend code 
   - in express js we need one package to use this redis : `redis` library(node package).
   - just create a simple express js server.
   - now you need to init redis in your backend
   - create one file `redis.js` and add some code that is already present in this project.
   - one file creation and code has done import the function and client from this file and export into express server file
   - and call this function in server file to init the redis 
   - now you are good to use this redis

- What are the differnt methods redis is providing?
   - set , setx , get  , getx , delete ,etc
   - lets discuss it one by one :
       - in redis manager class i have added the logic how to use each methods.

- How do we test our application latency , throughput?
  - I have use autocanon to test this application(with redis and without redis);
  - cmd : `autocannon -c 50 -d 20 http://localhost:3000/users/1` 
  - 50 :no of request , 20: till how much time.