// here also we need to create a client for publish and subscribe
/**
 * Why do we need two clients?
 * 
 * In a pub-sub architecture, we need one client to publish messages to a channel
 * and another client to subscribe to that channel and receive messages. This
 * separation allows for a decoupled architecture where publishers and subscribers
 * can operate independently.
 */