Basketball IQ Trainer

Basketball IQ Trainer is a decision-making training application designed to simulate real in-game basketball reads under time pressure. Users are presented with scenarios and must choose the best action before the clock runs out. Performance is scored, analyzed, and saved to a database via API routes.

The focus of the application is decision speed and correctness rather than physical execution.

---

Features

- Timed basketball decision scenarios
- Multiple difficulty clocks (10s, 6s, 3s)
- Two training modes:
  - Kiddie Mode (easier scenarios)
  - Pro Mode (more advanced reads)
- Overtime penalties and a hard fail condition
- Coach Mode with explanations of the optimal read
- Final score normalized to a 0–100 scale
- Performance ranking labels (e.g., NBA level, Varsity level)
- Persistent leaderboard backed by a database
- REST API routes for saving and retrieving sessions
- Mobile-friendly responsive layout

---

How It Works

1. The user selects training preferences such as mode, difficulty, and coach mode.
2. The application generates a randomized session of scenarios.
3. Each scenario starts a countdown timer.
4. The user makes a decision or hard-fails if time runs out.
5. Coach feedback explains the optimal basketball read.
6. Final results are saved to the database through an API route.
7. The leaderboard updates automatically.

---

Technology Stack

- Frontend: Next.js (App Router), React, TypeScript
- Backend: Next.js API Routes
- Database: SQLite
- ORM: Prisma
- State Management: React Hooks and localStorage

---

API Endpoints

POST /api/session  
Saves a completed training session to the database.

GET /api/leaderboard  
Returns the top 10 sessions ranked by score.

---

Mobile Support

The application is fully responsive and designed to work on mobile browsers, allowing short training sessions on the go.

---

Future Improvements

- User authentication and accounts
- Scenario analytics and mistake tracking
- Adaptive difficulty based on performance
- Expanded scenario library
- Progressive Web App support

---

Project Motivation:

I have played basketball my whole life, and with me being around the game so much, I've noticed that a lot of younger players struggle with their basketball IQ more than anything. Basketball IQ is typically trained informally through film study and experience, compared to skill which is trained on the court. I wanted to design this project to make decision-making into a repeatable, measurable training loop using software engineering principles.

AI usage:

AI was used to make the various scenerios so that the same 5 or 6 weren't recycled, as well as for debugging.