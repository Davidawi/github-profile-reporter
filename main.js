class GitHubUserNotFoundError extends Error {
  constructor(username) {
    super(`GitHub user not found: ${username}`);
    this.name = "GitHubUserNotFoundError";
    this.username = username;
  }
}

class GitHubReporter {
  constructor(username) {
    this.username = username;
  }

  #isRateLimited(response) {
    const remaining = response.headers.get("x-ratelimit-remaining");
    return response.status === 403 || response.status === 429 || remaining === "0";
  }

  #handleHttpError(response) {
    if (response.status === 404) {
      throw new GitHubUserNotFoundError(this.username);
    }

    if (this.#isRateLimited(response)) {
      throw new Error("GitHub rate limit reached. Try again later.");
    }

    throw new Error(`GitHub API request failed with status ${response.status}.`);
  }

  async getReport() {
    const headers = {
      "User-Agent": "github-profile-reporter-node",
      Accept: "application/vnd.github+json",
    };

    const profileUrl = `https://api.github.com/users/${encodeURIComponent(this.username)}`;
    const reposUrl = `https://api.github.com/users/${encodeURIComponent(this.username)}/repos?per_page=10&sort=updated`;

    const [profileResponse, reposResponse] = await Promise.all([
      fetch(profileUrl, { headers }),
      fetch(reposUrl, { headers }),
    ]);

    if (!profileResponse.ok) {
      this.#handleHttpError(profileResponse);
    }

    if (!reposResponse.ok) {
      this.#handleHttpError(reposResponse);
    }

    const [profileData, reposData] = await Promise.all([
      profileResponse.json(),
      reposResponse.json(),
    ]);

    const repositories = reposData.map((repo) => ({
      name: repo.name,
      language: repo.language || "No language listed",
      stars: typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0,
    }));

    const totalStars = repositories.reduce((sum, repo) => sum + repo.stars, 0);

    let mostStarredRepo = "None";
    let highestStars = -1;

    repositories.forEach((repo) => {
      if (repo.stars > highestStars) {
        highestStars = repo.stars;
        mostStarredRepo = repo.name;
      }
    });

    return {
      username: profileData.login || this.username,
      name: profileData.name || profileData.login || this.username,
      bio: profileData.bio || "No bio provided",
      followers: typeof profileData.followers === "number" ? profileData.followers : 0,
      publicReposCount:
        typeof profileData.public_repos === "number" ? profileData.public_repos : 0,
      shownCount: repositories.length,
      totalStars,
      mostStarredRepo,
      repositories,
    };
  }

  formatReport(report) {
    const lines = [
      "============================================",
      "         GITHUB PROFILE REPORTER",
      "============================================",
      "",
      `Username: ${report.username}`,
      `Name: ${report.name}`,
      `Bio: ${report.bio}`,
      `Followers: ${report.followers}`,
      `Public repositories on GitHub: ${report.publicReposCount}`,
      `Repositories shown: ${report.shownCount}`,
      "",
      "RECENTLY UPDATED REPOSITORIES",
      "--------------------------------------------",
      "",
    ];

    if (report.repositories.length === 0) {
      lines.push("No public repositories returned.");
    } else {
      report.repositories.forEach((repo, index) => {
        const starLabel = repo.stars === 1 ? "1 star" : `${repo.stars} stars`;
        lines.push(`${index + 1}. ${repo.name} | ${repo.language} | ${starLabel}`);
      });
    }

    lines.push(
      "",
      "--------------------------------------------",
      "",
      `Total stars in shown repositories: ${report.totalStars}`,
      `Most starred shown repository: ${report.mostStarredRepo}`
    );

    return lines.join("\n");
  }
}

async function runReports(usernames) {
  for (const username of usernames) {
    const reporter = new GitHubReporter(username);

    try {
      const report = await reporter.getReport();
      const formatted = reporter.formatReport(report);
      console.log(formatted);
    } catch (error) {
      if (error instanceof GitHubUserNotFoundError) {
        console.log(error.message);
      } else if (
        error &&
        error.message === "GitHub rate limit reached. Try again later."
      ) {
        console.log(error.message);
      } else if (error instanceof TypeError) {
        console.log("Could not reach GitHub. Check your connection.");
      } else {
        console.log(
          error && error.message
            ? error.message
            : "Could not reach GitHub. Check your connection."
        );
      }
    } finally {
      console.log("Report attempt finished.");
      console.log("");
    }
  }
}

const developerUsernames = ["octocat", "torvalds"];
runReports(developerUsernames);