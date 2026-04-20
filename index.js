const express = require("express");
const { ApolloServer } = require("apollo-server-express");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

const connectDB = require("./db");
const typeDefs = require("./schema");
const resolvers = require("./resolvers");
const User = require("./models/User");
const Book = require("./models/Book");
const Review = require("./models/Review");

dotenv.config();

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}

const startServer = async () => {
  await connectDB();

  const app = express();

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async ({ req }) => {
      const authHeader = req.headers.authorization || "";
      let user = null;

      if (authHeader.startsWith("Bearer ")) {
        const token = authHeader.replace("Bearer ", "").trim();

        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          user = await User.findById(decoded.id);
        } catch (_error) {
          user = null;
        }
      }

      return {
        user,
        jwtSecret: JWT_SECRET,
        models: { User, Book, Review }
      };
    }
  });

  await server.start();
  server.applyMiddleware({ app, path: "/graphql" });

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}/graphql`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
