# GitHub Profile Reporter

## About the Project

GitHub Profile Reporter is a Node.js console application that fetches live public GitHub data for two developers and prints a readable summary of each developer's profile and up to ten recently updated public repositories.

It uses the following public GitHub REST API endpoints:
- `GET https://api.github.com/users/USERNAME`
- `GET https://api.github.com/users/USERNAME/repos?per_page=10&sort=updated`

## Features

- Reports on two public GitHub users.
- Lists recently updated public repositories.
- Summarizes repository star counts.
- Handles missing users, rate limits, and network errors.

## Technologies Used

- JavaScript
- Node.js 22 or later
- GitHub REST API

## Week 2 Concepts Demonstrated

- **Promises:** `fetch()` and `response.json()` return promises that represent pending, fulfilled, or rejected states as network requests and JSON parsing complete.
- **async/await:** `getReport()` and `runReports()` use `async` and `await` to write asynchronous workflows cleanly while keeping code readable.
- **Promise.all():** Inside `getReport()`, the profile request and repository request are independent, so `Promise.all()` starts both in parallel and waits for both to resolve.
- **try/catch/finally:** The calling loop wraps each report attempt in `try`/`catch` to handle missing users, rate limits, and network failures gracefully, and uses `finally` to print `Report attempt finished.` after every attempt.
- **A custom error class:** `GitHubUserNotFoundError` extends `Error` so HTTP `404` responses can be identified distinctly and reported cleanly.
- **A class with two separate instances:** `GitHubReporter` encapsulates `this.username`, `getReport()`, and `formatReport(report)`. Creating separate instances keeps each developer's username and report independent. Each `new GitHubReporter(...)` object is a class instance with its own `this.username` and class methods, whereas the objects returned by `response.json()` and `getReport()` are plain data objects without `GitHubReporter` methods.

### Alternative `.then()`, `.catch()`, and `.finally()` Example

```javascript
const sampleReporter = new GitHubReporter("octocat");

sampleReporter
  .getReport()
  .then((report) => {
    console.log(sampleReporter.formatReport(report));
  })
  .catch((error) => {
    console.log(error.message);
  })
  .finally(() => {
    console.log("Report attempt finished.");
  });