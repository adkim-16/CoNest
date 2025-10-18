const users = [
  {
    id: "1",
    username: "bryan",
    email: "bryan@example.com",
    firstName: "Bryan",
    lastName: "Phillips",
    password: "hashedPassword123", // In real app, this would be properly hashed
    dateCreated: "2025-10-15T10:00:00Z",
  },
  {
    id: "2",
    username: "casey",
    email: "casey@example.com",
    firstName: "Casey",
    lastName: "Johnson",
    password: "hashedPassword456",
    dateCreated: "2025-10-16T09:30:00Z",
  },
  {
    id: "3",
    username: "ricky",
    email: "ricky@example.com",
    firstName: "Ricky",
    lastName: "Martinez",
    password: "hashedPassword789",
    dateCreated: "2025-10-17T14:15:00Z",
  },
  {
    id: "4",
    username: "kevin",
    email: "kevin@example.com",
    firstName: "Kevin",
    lastName: "Smith",
    password: "hashedPasswordABC",
    dateCreated: "2025-10-18T08:45:00Z",
  },
];

module.exports = { users };