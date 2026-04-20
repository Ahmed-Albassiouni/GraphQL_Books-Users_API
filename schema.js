const { gql } = require("apollo-server-express");

const typeDefs = gql`
  scalar Date

  enum Genre {
    ACTION
    FANTASY
    DRAMA
    HISTORY
    SCIENCE
    FICTION
    ROMANCE
    HORROR
    BIOGRAPHY
    OTHER
  }

  type User {
    id: ID!
    name: String!
    email: String!
    books: [Book]
    createdAt: Date
    updatedAt: Date
  }

  type Book {
    id: ID!
    title: String!
    pages: Int!
    genre: Genre
    author: User!
    reviews: [Review]
    averageRating: Float
    createdAt: Date
    updatedAt: Date
  }

  type Review {
    id: ID!
    rating: Int!
    comment: String
    user: User!
    book: Book!
    createdAt: Date
    updatedAt: Date
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input SignupInput {
    name: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input AddBookInput {
    title: String!
    pages: Int!
    genre: Genre
  }

  input updateBookInput {
    id: ID!
    title: String
    pages: Int
  }

  input AddReviewInput {
    bookId: ID!
    rating: Int!
    comment: String
  }

  type Query {
    hello: String!
    books(genre: Genre, limit: Int, skip: Int): [Book]
    myBooks: [Book]
    me: User
  }

  type Mutation {
    signup(input: SignupInput!): AuthPayload
    login(input: LoginInput!): AuthPayload
    addBook(input: AddBookInput!): Book
    updateBook(input: updateBookInput): Book
    deleteBook(id: ID!): String
    addReview(input: AddReviewInput): Review
  }
`;

module.exports = typeDefs;
