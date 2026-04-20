# GraphQL Lab - Tasks 0 to 9

## Run

1. `npm install`
2. Create `.env` (or copy from `.env.example`)
3. `npm run dev`
4. Open `http://localhost:5000/graphql`

---

## Task 0 - Environment variables

Done:
- Added `dotenv`
- Moved Mongo URI and JWT secret to `.env`
- Added `.env` to `.gitignore`

Example expected startup:

```txt
MongoDB connected successfully
Server running on http://localhost:5000/graphql
```

---

## Task 1 - `me` query auth guard

Query (without Authorization header):

```graphql
query {
  me {
    id
    name
  }
}
```

Expected:

```json
{
  "errors": [
    {
      "message": "You must be logged in"
    }
  ],
  "data": {
    "me": null
  }
}
```

---

## Task 2 - `updateBook` mutation

Mutation:

```graphql
mutation {
  updateBook(input: { id: "BOOK_ID", title: "New Title", pages: 300 }) {
    id
    title
    pages
  }
}
```

Expected:
- Works only for logged-in author.
- Another user gets `Not authorized`.

---

## Task 3 - `deleteBook` mutation

Mutation:

```graphql
mutation {
  deleteBook(id: "BOOK_ID")
}
```

Expected success:

```json
{
  "data": {
    "deleteBook": "Book deleted successfully"
  }
}
```

Expected unauthorized:

```json
{
  "errors": [
    {
      "message": "Not authorized"
    }
  ]
}
```

---

## Task 4 - Filtering and pagination on `books`

Query:

```graphql
query {
  books(genre: FICTION, limit: 2, skip: 0) {
    title
    genre
    createdAt
  }
}
```

Expected:
- Only FICTION books
- Max 2 results
- Newest first (sorted by `createdAt: -1`)

---

## Task 5 - `myBooks` query

Query:

```graphql
query {
  myBooks {
    id
    title
  }
}
```

Expected:
- Requires auth
- Returns only books where `author == current user`

---

## Task 6 - Field-level resolver `Book.author`

Query without author:

```graphql
query {
  books {
    title
  }
}
```

Expected:
- No author resolver log.

Query with author:

```graphql
query {
  books {
    title
    author {
      name
    }
  }
}
```

Expected:
- Console log appears:

```txt
[Book.author] loading author for book: <bookId>
```

---

## Task 7 - Password safety

Query:

```graphql
query {
  me {
    id
    name
    password
  }
}
```

Expected schema error:

```json
{
  "errors": [
    {
      "message": "Cannot query field \"password\" on type \"User\"."
    }
  ]
}
```

---

## Task 8 (Bonus) - Reviews

Add review:

```graphql
mutation {
  addReview(input: { bookId: "BOOK_ID", rating: 5, comment: "Excellent" }) {
    id
    rating
    comment
  }
}
```

Expected:
- Auth required
- Same user cannot review same book twice

Get reviews and average:

```graphql
query {
  books(limit: 5) {
    title
    averageRating
    reviews {
      rating
      comment
      user {
        name
      }
    }
  }
}
```

---

## Task 9 (Bonus) - Date scalar

Query:

```graphql
query {
  books(limit: 1) {
    title
    createdAt
    updatedAt
  }
}
```

Expected:
- Dates returned as ISO strings via custom `Date` scalar.
