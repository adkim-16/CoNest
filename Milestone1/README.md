# Team Project: Milestone 1

## CoNest: A Roommate Responsibility Tracker

## Progress Report

### Completed Features

- Most REST API endpoints working with mock data
- HTML Routing
- Wireframes finished
- Static Pages for each HTML Page

### Pending Features

- Interactivity
- Finishing ALL REST API Endpoints / Backend Features.
- Database Implementation
- Connecting Backend / Frontend

### Page Implementation Progress

| Page               | Status | Wireframe                                       |
| ------------------ | ------ | ----------------------------------------------- |
| Login              | ✅     | [wireframe](/Proposal/wireframes/login.png)     |
| Dashboard          | 65%    | [wireframe](/Proposal/wireframes/dash.png)      |
| Chores             | 65%    | [wireframe](/Proposal/wireframes/chores.png)    |
| Bills              | 65%    | [wireframe](/Proposal/wireframes/bills.png)     |
| Supplies           | 65%    | [wireframe](/Proposal/wireframes/supplies.png)  |
| Tasks              | 65%    | [wireframe](/Proposal/wireframes/tasks.png)     |
| Agreements         | 85%    | [wireframe](/Proposal/wireframes/agreement.png) |
| Registration       | ✅     | [wireframe](/Proposal/wireframes/register.png)  |
| Managing Roommates | 85%    | [wireframe](/Proposal/wireframes/roommate.png)  |

## API Documentation

| Method | Route              | Description                                                |
| ------ | ------------------ | ---------------------------------------------------------- |
| `POST` | `/login`           | Receives an email and password                             |
| `POST` | `/logout`          | Log out the current user                                   |
| `POST` | `/register`        | Creates a new user account and returns the new user object |
| `GET`  | `/users`           | Retrieves an array of all active users in the system       |
| `GET`  | `/users/:userId`   | Retrieves a user by its Id                                 |
| `GET`  | `/chores`          | Retrieves alls the chores                                  |
| `POST` | `/chores`          | Adds a chore                                               |
| `PUT`  | `/chores/:id`      | Edits a chore                                              |
| `GET`  | `/bills/:userId`   | Retrieves user's current bills                             |
| `POST` | `/bills`           | Adds a bill to the list                                    |
| `PUT`  | `/bills/:id`       | Updates a bill's data                                      |
| `POST` | `/supplies`        | Add a supply to the supply list                            |
| `GET`  | `/supplies`        | Retrieves the shared supply list                           |
| `GET`  | `/supplies/:user`  | Retrieve personal supply list                              |
| `GET`  | `/supplies/:id`    | Add a supply to the supply list                            |
| `PUT`  | `/supplies/:id`    | Edit a supply item                                         |
| `POST` | `/supplies/:id`    | Add a supply to the supply list                            |
| `POST` | `/tasks`           | Add a task                                                 |
| `GET`  | `/tasks`           | Retrieve all tasks                                         |
| `PUT`  | `/tasks/{id}`      | Update a specified task                                    |
| `POST` | `/agreement`       | Add a section                                              |
| `GET`  | `/agreement`       | Retrieve all sections                                      |
| `GET`  | `/signatures`      | Retrieve all Roommate Signatures for agreement.            |
| `PUT`  | `/agreenment/{id}` | Update a section                                           |

## Team Member Contributions

#### Alyssa Kim

- Redid wireframes
- Login, Register, Agreements, Supplies HTML Pages

#### Bryan Phillips

- REST API endpoints
- HTML Routing

#### Ricky Rodriguez

- Chores, Bills, Dashboard, Roommates, Tasks HTML Pages

#### Milestone Effort Contribution

| Bryan Phillips | Alyssa Kim | Ricky Rodriguez |
| -------------- | ---------- | --------------- |
| 33.33%         | 33.33%     | 33.33%          |
