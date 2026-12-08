\# SIGNAL LOST – THE DAILY DECODE



\*\*One Signal. One Mystery. Decode the Unknown.\*\*



SIGNAL LOST is a daily cyber mystery game built for Reddit using the Devvit platform. Players take the role of intelligence operatives and investigate intercepted transmissions by completing three stages of challenges.



\## Game Overview



Every daily operation presents an intercepted signal containing clues that players must analyze, decode, and use to complete a final extraction.



\### Gameplay Stages



1\. \*\*Signal Detection\*\* – Identify the modulation signature and classify the intercepted signal.

2\. \*\*Cipher Analysis\*\* – Identify the encryption method and decode the intercepted message.

3\. \*\*Final Extraction\*\* – Use the recovered intelligence to determine the final verification key.



\## Features



\- Daily UTC-based intelligence missions.

\- Three-stage interactive gameplay.

\- Multiple cipher techniques, including Caesar, Atbash, Binary, Morse, and substitution.

\- Progressive intelligence hints.

\- Score calculation based on accuracy, completion time, hints, and incorrect attempts.

\- XP rewards and six clearance ranks.

\- Achievements and progression tracking.

\- Operative profile and completed mission history.

\- Daily, weekly, and all-time leaderboards.

\- Reddit account integration.

\- Persistent player progression using Devvit Redis storage.

\- Moderator menu action for creating daily mission posts.



\## Clearance Ranks



| Rank | Required XP |

|---|---:|

| Recruit | 0 |

| Analyst | 300 |

| Cryptographer | 800 |

| Intelligence Officer | 1,600 |

| Master Operative | 3,000 |

| Ghost Protocol | 5,000 |



\## Technology Stack



\- React 19

\- TypeScript

\- Node.js

\- Express

\- Vite

\- Reddit Devvit Web

\- Redis storage

\- Esbuild



\## Project Structure



```text

Signal-Lost-Game/

├── server/

│   ├── data/

│   ├── reddit/

│   ├── routes/

│   ├── services/

│   └── storage/

├── src/

├── devvit.json

├── index.html

├── package.json

├── package-lock.json

├── server.ts

├── tsconfig.json

└── vite.config.ts

```



\## Local Setup



\### Requirements



\- Node.js

\- npm

\- Git

\- Reddit account

\- Reddit Devvit CLI access



\### Installation



Clone the repository:



```bash

git clone https://github.com/amarnath-vavilala/Signal-Lost-Game.git

cd Signal-Lost-Game

```



Install dependencies:



```bash

npm install

```



Log in to Devvit:



```bash

npx devvit login

```



\### Code Validation



Run TypeScript checks:



```bash

npm run lint

```



Build the application:



```bash

npm run build

```



\### Reddit Playtest



Start the Reddit Devvit playtest:



```bash

npx devvit playtest

```



Follow the generated Reddit URL to open the playtest application.



\## Building for Production



The production build generates:



\- Frontend assets in `dist/client`

\- Devvit server bundle in `dist/server/index.cjs`



Run:



```bash

npm run build

```



\## Mission Scoring



Mission scores are calculated using the game's scoring rules, including:



\- Base mission score

\- Accuracy bonus

\- Time bonus

\- Hint penalties

\- Incorrect-attempt penalties



Successful missions award experience points and can unlock achievements and higher clearance ranks.



\## Project Status



SIGNAL LOST has been successfully tested in a Reddit Devvit playtest.



Verified functionality includes:



\- Reddit custom post creation

\- Three-stage mission completion

\- Answer validation

\- Score and XP calculation

\- Achievement unlocking

\- Operative profile

\- Daily, weekly, and all-time leaderboards

\- Progress persistence after page refresh



\## Repository



GitHub: https://github.com/amarnath-vavilala/Signal-Lost-Game



\---



\*\*SIGNAL LOST – THE DAILY DECODE\*\*



\*One Signal. One Mystery. Decode the Unknown.\*

