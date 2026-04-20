const { GraphQLError, Kind } = require("graphql");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const requireAuth = (user) => {
  if (!user) {
    throw new GraphQLError("You must be logged in", {
      extensions: { code: "UNAUTHENTICATED" }
    });
  }
};

const parseDateValue = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new GraphQLError("Invalid Date format");
  }

  return date;
};

const resolvers = {
  Date: {
    serialize(value) {
      if (value instanceof Date) {
        return value.toISOString();
      }

      return parseDateValue(value).toISOString();
    },
    parseValue(value) {
      return parseDateValue(value);
    },
    parseLiteral(ast) {
      if (ast.kind !== Kind.STRING) {
        throw new GraphQLError("Date must be an ISO string");
      }
      return parseDateValue(ast.value);
    }
  },

  Query: {
    hello: () => "Hello from GraphQL Lab",

    books: async (_parent, { genre, limit = 10, skip = 0 }, { models }) => {
      const filter = {};
      if (genre) {
        filter.genre = genre;
      }

      const safeLimit = limit > 0 ? limit : 10;
      const safeSkip = skip >= 0 ? skip : 0;

      return models.Book.find(filter)
        .sort({ createdAt: -1 })
        .limit(safeLimit)
        .skip(safeSkip);
    },

    myBooks: async (_parent, _args, { user, models }) => {
      requireAuth(user);
      return models.Book.find({ author: user._id }).sort({ createdAt: -1 });
    },

    me: async (_parent, _args, { user }) => {
      requireAuth(user);
      return user;
    }
  },

  Mutation: {
    signup: async (_parent, { input }, { models, jwtSecret }) => {
      const existingUser = await models.User.findOne({ email: input.email });
      if (existingUser) {
        throw new GraphQLError("Email already in use", {
          extensions: { code: "BAD_USER_INPUT" }
        });
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);
      const user = await models.User.create({
        name: input.name,
        email: input.email,
        password: hashedPassword
      });

      const token = jwt.sign({ id: user._id }, jwtSecret, { expiresIn: "7d" });
      return { token, user };
    },

    login: async (_parent, { input }, { models, jwtSecret }) => {
      const user = await models.User.findOne({ email: input.email }).select(
        "+password"
      );

      if (!user) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" }
        });
      }

      const isPasswordValid = await bcrypt.compare(input.password, user.password);

      if (!isPasswordValid) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" }
        });
      }

      const token = jwt.sign({ id: user._id }, jwtSecret, { expiresIn: "7d" });
      return { token, user };
    },

    addBook: async (_parent, { input }, { user, models }) => {
      requireAuth(user);

      return models.Book.create({
        title: input.title,
        pages: input.pages,
        genre: input.genre || "OTHER",
        author: user._id
      });
    },

    updateBook: async (_parent, { input }, { user, models }) => {
      requireAuth(user);

      if (!input?.id) {
        throw new GraphQLError("Book id is required", {
          extensions: { code: "BAD_USER_INPUT" }
        });
      }

      const book = await models.Book.findById(input.id);
      if (!book) {
        throw new GraphQLError("Book not found", {
          extensions: { code: "NOT_FOUND" }
        });
      }

      if (book.author.toString() !== user._id.toString()) {
        throw new GraphQLError("Not authorized", {
          extensions: { code: "FORBIDDEN" }
        });
      }

      if (input.title !== undefined) {
        book.title = input.title;
      }
      if (input.pages !== undefined) {
        book.pages = input.pages;
      }

      await book.save();
      return book;
    },

    deleteBook: async (_parent, { id }, { user, models }) => {
      requireAuth(user);

      const book = await models.Book.findById(id);
      if (!book) {
        throw new GraphQLError("Book not found", {
          extensions: { code: "NOT_FOUND" }
        });
      }

      if (book.author.toString() !== user._id.toString()) {
        throw new GraphQLError("Not authorized", {
          extensions: { code: "FORBIDDEN" }
        });
      }

      await models.Book.findByIdAndDelete(id);
      await models.Review.deleteMany({ book: id });

      return "Book deleted successfully";
    },

    addReview: async (_parent, { input }, { user, models }) => {
      requireAuth(user);

      if (!input?.bookId) {
        throw new GraphQLError("bookId is required", {
          extensions: { code: "BAD_USER_INPUT" }
        });
      }

      const book = await models.Book.findById(input.bookId);
      if (!book) {
        throw new GraphQLError("Book not found", {
          extensions: { code: "NOT_FOUND" }
        });
      }

      const existingReview = await models.Review.findOne({
        book: input.bookId,
        user: user._id
      });

      if (existingReview) {
        throw new GraphQLError("You already reviewed this book", {
          extensions: { code: "BAD_USER_INPUT" }
        });
      }

      return models.Review.create({
        rating: input.rating,
        comment: input.comment,
        user: user._id,
        book: input.bookId
      });
    }
  },

  User: {
    books: async (user, _args, { models }) => {
      return models.Book.find({ author: user._id }).sort({ createdAt: -1 });
    }
  },

  Book: {
    author: async (book, _args, { models }) => {
      console.log(`[Book.author] loading author for book: ${book._id}`);
      return models.User.findById(book.author);
    },

    reviews: async (book, _args, { models }) => {
      return models.Review.find({ book: book._id }).sort({ createdAt: -1 });
    },

    averageRating: async (book, _args, { models }) => {
      const bookObjectId =
        typeof book._id === "string"
          ? new mongoose.Types.ObjectId(book._id)
          : book._id;

      const result = await models.Review.aggregate([
        { $match: { book: bookObjectId } },
        { $group: { _id: "$book", avgRating: { $avg: "$rating" } } }
      ]);

      if (!result.length) {
        return 0;
      }

      return Number(result[0].avgRating.toFixed(2));
    }
  },

  Review: {
    user: async (review, _args, { models }) => {
      return models.User.findById(review.user);
    },

    book: async (review, _args, { models }) => {
      return models.Book.findById(review.book);
    }
  }
};

module.exports = resolvers;
