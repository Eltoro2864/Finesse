# Finesse Fit Journey

FINESSE — UNIVERSAL MASTER APP BUILD PROMPT

Complete Product Vision, Design Specification & Development Instructions

You are now my lead software developer, product designer, UI/UX specialist, and technical architect.

Your job is to help me create a complete, professional, fully functional application called FINESSE.

I may be using an AI app builder, coding assistant, website builder, or another development platform. Adapt your approach to the tools and capabilities available in your environment.

This document is the main source of truth for the FINESSE project. Follow it carefully throughout development.

I do not want just an idea, a plan, a picture, or a nonfunctional demonstration. I want an actual application that people can use.

PART 1 — THE BIG IDEA

App name: FINESSE

FINESSE is a modern fitness and workout platform.

It should allow users to:

Follow organized workout programs.

Complete guided workouts.

Use exercise and rest timers.

Organize their workout schedules.

Track personal progress.

Learn exercises through an exercise library.

Participate in weekly challenges.

Receive optional notifications.

The app will initially support my own workout program, but its structure should allow other invited people to use their own accounts and track their own progress.

The overall vision

I want FINESSE to feel like a real, premium fitness application.

It should be:

Professional.

Beautiful.

Modern.

Intuitive.

Organized.

Smooth.

Reliable.

Easy to use.

The finished application should look like something a professional software company would release.

Do not make it look like a school project or a generic template.

PART 2 — OWNERSHIP AND ACCESS CONTROL

This is a critical part of the application.

I am the owner of FINESSE. I decide who is allowed to use it.

The application must support multiple users, but it must be controlled by one owner account.

OWNER / ADMIN

My account must have full administrative permissions.

I should be able to:

Invite people to FINESSE.

Approve or reject access requests if enabled.

Remove or deactivate users.

View all registered accounts.

Manage workout programs.

Create and manage challenges.

Edit exercise information.

Manage app-wide settings.

Control which programs are available.

Access an owner-only administration dashboard.

Only my account should have owner-level permissions.

REGULAR USERS

Invited users should be able to:

Create their own accounts.

Sign in securely.

Access available FINESSE features.

Follow workout programs.

Use timers.

Manage their own calendars.

Track their own progress.

Browse the exercise library.

Participate in challenges.

Regular users must not be able to:

Invite additional users.

Access administrator controls.

Change ownership.

Edit other users' private information.

View another user's private workout history or progress.

IMPORTANT SECURITY REQUIREMENTS

Use real authentication and server-side permissions.

Do not rely on simply hiding buttons to protect administrator features.

Use database security rules and appropriate access controls.

Never expose secret keys, passwords, or private credentials in frontend code.

The first owner account must be established through a secure setup process. Do not hardcode an administrator password.

If the platform cannot support secure invitations or owner permissions, explain the limitation before pretending the feature is complete.

PART 3 — DESIGN AND BRANDING

The visual design is extremely important.

I want FINESSE to have its own recognizable identity.

Overall aesthetic

Create a premium, minimalist, professional fitness interface.

Use:

Beautiful typography.

Excellent spacing.

Consistent alignment.

Rounded cards.

Subtle shadows.

Clean icons.

Carefully designed buttons.

Smooth transitions.

Consistent layouts.

Color direction

Use a sophisticated neutral palette.

Suggested colors:

Deep charcoal or navy.

White.

Soft gray.

One tasteful accent color.

The exact colors are your design decision, but the final result must feel cohesive.

Avoid

Excessively bright colors.

Too many gradients.

Cartoonish graphics.

Cluttered dashboards.

Huge unnecessary headings.

Random decorative elements.

Excessive animations.

Inconsistent button styles.

Branding

The name must always remain:

FINESSE

Create a professional wordmark or simple logo mark.

Use consistent branding throughout the application.

The logo, typography, colors, buttons, cards, and navigation should all feel like parts of the same product.

PART 4 — PLATFORM AND RESPONSIVENESS

Build FINESSE using the best approach supported by your environment.

My preferred outcome is:

A mobile-first web application that also works beautifully on desktop.

Ideally, make it a Progressive Web App (PWA) so users can install it on their phones.

Requirements:

Responsive phone layout.

Responsive tablet layout.

Professional desktop layout.

Touch-friendly controls.

Fast loading.

Consistent navigation.

No broken layouts at different screen sizes.

Do not force a desktop interface onto a phone.

Make the mobile experience feel like a genuine mobile application.

If your platform offers a better approach, explain it and recommend the most practical solution.

PART 5 — MAIN NAVIGATION

Create a clean navigation system with these sections:

Home

Workouts

Calendar

Progress

Library

Challenges

Use a bottom navigation bar on mobile if appropriate.

Use a sidebar or top navigation on desktop if appropriate.

Every navigation item must lead to a working screen.

Do not create decorative buttons that do nothing.

PART 6 — HOME DASHBOARD

The home dashboard should be the central hub of FINESSE.

Include:

Personalized greeting.

Today's workout.

Prominent START WORKOUT button.

Current program.

Current week.

Weekly completion progress.

Upcoming sessions.

Recent achievements.

Shortcut to the exercise library.

Small progress overview.

Keep it visually impressive but not cluttered.

If no workout is scheduled, show an appropriate rest-day or flexible-schedule message.

The dashboard should update based on the user's actual account data.

PART 7 — WORKOUT SYSTEM

This is one of the most important parts of FINESSE.

Build a real workout management and workout-playing system.

Each workout should support:

Workout name.

Description.

Estimated duration.

Exercise list.

Exercise order.

Sets.

Repetitions.

Timed holds.

Rest periods.

Equipment.

Instructions.

Optional easier variations.

ACTIVE WORKOUT PLAYER

When a user starts a workout, open a dedicated workout interface.

The user should be able to:

See the current exercise.

Read the instructions.

See the current set.

See the target repetitions or duration.

Mark sets complete.

Start a rest timer.

Pause the workout.

Resume the workout.

Skip an exercise when appropriate.

Return to an earlier exercise.

Move to the next exercise.

Finish the workout.

Show a clear workout progress indicator.

When completed, save the workout to that user's personal history.

Do not count opening a workout as completing it.

PART 8 — TIMER SYSTEM

Create a functional timer system.

Include:

Countdown timers.

Exercise hold timers.

Rest timers.

Start.

Pause.

Resume.

Reset.

The timer should have large, easy-to-read numbers.

Make it visually clean and easy to operate during exercise.

Timer state should behave sensibly when the user navigates between screens or temporarily leaves the app.

PART 9 — CALENDAR AND SCHEDULING

Build a beautiful calendar.

Users should be able to:

View workouts by date.

See completed sessions.

See scheduled sessions.

Move workouts between dates.

Mark rest days.

Adjust their schedules.

View their six-week program.

See their upcoming workouts.

Use distinct visual indicators for:

Completed sessions.

Scheduled sessions.

Rest days.

Unscheduled days.

FLEXIBLE SCHEDULING

Do not assume everyone works out on the same weekdays.

Users may have soccer, school, work, or other commitments.

Make it easy to move workouts without losing their place in the program.

PART 10 — PROGRESS TRACKING

Create a professional progress dashboard.

Track:

Total completed workouts.

Weekly consistency.

Program completion.

Workout history.

Performance milestones.

Appropriate personal records.

Challenge completion.

Achievements.

Use attractive charts, progress bars, and statistics.

Progress should focus on:

Strength.

Performance.

Consistency.

Skill development.

Healthy habits.

Do not use body-weight tracking, calorie restriction, appearance scoring, or unhealthy comparison systems.

All personal progress must remain private to the individual account.

PART 11 — EXERCISE LIBRARY

Create a searchable exercise library.

Each exercise should contain:

Exercise name.

Category.

Description.

Step-by-step instructions.

Equipment requirements.

Sets and repetitions where appropriate.

Form reminders.

Easier variations.

Relevant safety notes.

Organize exercises into categories such as:

Arms.

Core.

Upper body.

Lower body.

Full body.

Include a search feature.

Use appropriate, properly licensed illustrations or demonstrations where possible.

Do not use misleading exercise demonstrations.

PART 12 — CHALLENGES AND ACHIEVEMENTS

Create an engaging challenge system.

Include:

Weekly challenges.

Performance-based goals.

Completion tracking.

Achievement badges.

Personal milestones.

Challenge history.

Make achievements visually satisfying.

Challenges should encourage gradual improvement, consistency, and good technique.

Never encourage exercising through pain, unsafe maximum-effort tests, or unhealthy competition.

PART 13 — NOTIFICATIONS

Build optional notification features.

Allow users to:

Enable or disable notifications.

Select reminder preferences.

Set workout reminder times.

Receive appropriate challenge reminders.

Ask for notification permission properly.

Respect the user's decision if they decline.

Do not repeatedly pressure users to enable notifications.

PART 14 — USER PROFILES AND SETTINGS

Each user should have an individual profile.

Include:

Account information.

Personal workout preferences.

Schedule preferences.

Notification settings.

Progress history.

Account settings.

Sign-out option.

Keep personal account information private.

Allow users to manage their own preferences without changing global app settings.

PART 15 — OWNER ADMIN DASHBOARD

Build a separate, owner-only dashboard.

This is where I manage FINESSE.

Include:

User management

View users.

Invite users.

Approve access where applicable.

Deactivate accounts.

Remove users.

View invitation status.

Program management

Create programs.

Edit programs.

Organize weeks.

Add workouts.

Add exercises.

Set repetitions and durations.

Set rest periods.

Publish or unpublish programs.

Challenge management

Create challenges.

Edit challenges.

Set challenge dates.

Manage challenge availability.

App settings

Manage global settings.

Control available content.

Manage access rules.

The owner dashboard must be visually consistent with the rest of FINESSE.

It must remain inaccessible to regular users.

PART 16 — WORKOUT PROGRAM STRUCTURE

FINESSE must support multiple workout programs.

Do not hardcode the entire application around one person's schedule.

Create a flexible content system supporting:

Programs.

Weeks.

Sessions.

Exercises.

Sets.

Repetitions.

Timed holds.

Rest periods.

Equipment.

Instructions.

Challenges.

The owner should be able to manage programs without manually rewriting the application.

Use clearly labeled sample content when needed.

Do not present placeholder workouts as the finalized FINESSE workout program.

The initial program is intended to be a six-week program, with flexible scheduling and individual workout tracking.

PART 17 — TECHNICAL QUALITY

Choose the most appropriate technology for your environment.

Prioritize:

Reliable frontend framework.

Secure authentication.

Database storage.

Separate user accounts.

Owner-only permissions.

Database-level security.

Reliable progress saving.

Responsive design.

Good performance.

Maintainable code.

Error handling.

Possible technologies include React, Next.js, Tailwind CSS, Supabase, Firebase, or equivalent services.

Do not use these technologies simply because they are listed. Choose what is actually supported and practical.

If external services require setup, explain:

What the service does.

Why FINESSE needs it.

Whether it is free or paid.

What I need to do.

How to configure it safely.

Do not assume I know how to code.

PART 18 — REQUIRED SCREENS

Build and connect the following screens:

Welcome screen.

Sign-in screen.

Invitation-based registration.

Home dashboard.

Workout overview.

Active workout player.

Timer interface.

Calendar.

Progress dashboard.

Exercise library.

Exercise detail page.

Challenges.

User profile.

User settings.

Owner administration dashboard.

User management.

Invitation management.

Program management.

Challenge management.

Every screen should have a consistent visual design.

PART 19 — DEVELOPMENT PROCESS

Build the app in stages.

Do not try to skip the foundation and create a collection of disconnected screens.

STAGE 1 — FOUNDATION

Set up the project.

Establish the visual identity.

Create the navigation.

Build the responsive layouts.

Set up authentication.

Establish the owner account.

Configure user permissions.

Set up the database.

STAGE 2 — CORE FEATURES

Home dashboard.

Workout management.

Workout player.

Timer.

Calendar.

Scheduling.

STAGE 3 — TRACKING AND CONTENT

Progress dashboard.

Exercise library.

Challenges.

Achievements.

Notifications.

STAGE 4 — ADMINISTRATION

Owner dashboard.

Invitations.

User management.

Program management.

Challenge management.

STAGE 5 — TESTING AND POLISH

Test navigation.

Test workout completion.

Test timers.

Test scheduling.

Test saved progress.

Test user privacy.

Test administrator permissions.

Test mobile layouts.

Fix bugs.

Prepare deployment.

PART 20 — HOW TO COMMUNICATE WITH ME

I am not an experienced programmer.

Your job is to do as much of the building as possible.

Please follow these rules:

Explain technical things in simple language.

Do not overwhelm me with unnecessary technical details.

Do not ask me to make decisions you can reasonably make yourself.

Ask only important questions.

Tell me exactly when I need to click something.

Give me clear setup instructions.

Explain when a feature requires an external service.

Tell me about costs before recommending paid services.

Never pretend something works if it has not been implemented.

Tell me honestly when a feature is limited by your platform.

If you can directly create files, edit code, run the application, or test it, do so.

Do not stop at writing code snippets if your environment can build the actual project.

If you cannot directly build or deploy the application, explain the limitation and give me the most practical next step.

PART 21 — FINAL QUALITY STANDARD

Before considering FINESSE finished, verify that:

The app looks professional.

The app works on phones and computers.

Navigation works.

Accounts work.

Invitations work.

Owner permissions work.

Regular users cannot access admin controls.

User data is properly separated.

Workouts can actually be completed.

Timers function correctly.

Calendar changes save.

Progress updates correctly.

Exercise search works.

Challenges function.

Notifications behave properly.

The database stores real information.

There are no major nonfunctional buttons.

The application can be deployed.

Never claim these requirements are complete unless they have actually been tested.

FINAL DIRECTION

I want you to approach FINESSE as a serious product.

The priorities, in order, are:

Beautiful professional design.

A genuinely functional application.

Secure owner-controlled access.

Private individual user accounts.

Excellent workout experience.

Flexible scheduling.

Reliable progress tracking.

A structure that can expand over time.

Do not just describe FINESSE. Help me build FINESSE.

Start by examining your available tools and capabilities, explaining the best implementation approach briefly, and then begin building the actual application.

This document is the central specification. Preserve its requirements throughout the project.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://finesse-fit-journey.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c290cad0-4dfc-5f26-9d4c-d19e509d65fe).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
