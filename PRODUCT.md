# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Presenters** (the account holder): team leads, scrum masters, managers and directors running standups, retros and team check-ins; meetup and workshop organisers; and event hosts collecting feedback from bigger rooms (workshops and conferences of 100 or more). Many are first-time presenters who must build a presentation without help: a director once had to phone the owner to ask how.
- **The audience** (voters): people in the room or joining remotely who scan a QR code or type a code on their phone and answer. No sign-up, nothing to install, usually anonymous. They answer on a phone in one hand while the presenter talks, often on a 360–390px screen.
- **The big screen**: the presenter's laptop or a projector showing live results to the room, often through screen sharing for remote people.

## Product Purpose

LiveRate gets everyone in a room, and everyone dialled in, answering the same questions from their phones and seeing the results live on the big screen. It does what audience-response tools do (polls, scoring, quizzes, Q&A, word clouds, open answers), but simpler, and free to start. Success means a presenter goes from nothing to a working presentation without help, the room answers within seconds of seeing the code, and the results are clear enough to act on (an open point list, a report).

## Positioning

An all-round audience-response tool that is simpler than the big poll apps and free to start: start as a guest with no sign-up, build in a few taps, and the audience needs nothing but a phone. Team activities (answers growing as leaves on a tree, sticky notes on a wall, stars in a night sky, retros like the sailboat) are a bonus that sets it apart for teams, not the headline.

## Operating Context

- Live, time-boxed sessions: a 15-minute standup, an hour-long retro or workshop, a talk with Q&A at the end. The presenter talks while results move on the big screen; phones follow along at their own pace or follow the presenter.
- Mixed rooms: people in the room on one Wi-Fi, plus remote people watching a shared screen. Sized so a 100-person workshop on one Wi-Fi works; a presentation takes up to 1,000 voters.
- Sprints and repeat sessions: teams run the same retro or check-in every sprint (re-using one room code with past rounds kept is wanted, not built).
- After the session: the open point list (who does what, by when), the PDF report, CSV and Markdown exports, and an optional AI summary.
- Mostly Indian teams so far: Hindi/Hinglish words are in the bad-word filter, India's DPDP Act shapes privacy decisions, and the keep-warm window is set to IST working hours.

## Capabilities and Constraints

- **Question types** (the product's own names; keep them): Score items, Pick one, Pick several, Put in order, Number, Open answer, Audience Q&A, Word cloud, Quiz, plus the Yes / No / Not sure shortcut. Open answers can show as a board (tree, sticky notes, night sky). Planned next: Split 100 points (dot voting).
- **Other built features**: templates, team activities, AI-written questions and summaries, pictures, Follow me, open points, report / PDF, results on phones, 11 slide designs, fun illustrations, the "See how it works" walkthrough. CLAUDE.md is the full and current feature record.
- **Terms**: presentation, question, item (Score items), option, big screen, phones, guest code, open point, board, leaf, activity, Fit to screen, Follow me, Finish.
- **Accounts**: start as a guest (guest code to get back in; guest presentations deleted after 7 days) or save an account with email and password (kept). AI is for saved accounts only, with daily caps.
- **Limits**: up to 30 questions per presentation, 10 options per question, 1,000 voters per presentation, 100 presentations per account.
- **Infrastructure is free-tier**: Vercel Hobby (daily crons only), Neon free plan (100 compute-hours a month, so a cold start outside the keep-warm window), Google Gemini free tier for AI. Results update by short polling (about 1.5 s); no WebSockets or third-party realtime services.
- **Privacy is a product feature**: answers are anonymous unless the presenter turns on names; the privacy page (`lib/privacy.ts`) must stay true whenever something new is stored or a new outside service is added. Hidden answers never reach voters or the AI.
- **Moderation**: a bad-word filter on everything people type that reaches a screen, and the presenter can hide answers, words, names and quiz players.
- **Undecided**: pricing and company customers. LiveRate is free today; whether and how it charges is not decided. Terms of use and a legal review are not done (wanted before charging or signing company customers). The free Gemini tier may let Google use prompts, which matters before AI is used with sensitive answers.
- **Parked**: kids and classrooms (incumbents, and parental-consent law). If it returns, a narrow Classroom mode, not a kids product.

## Brand Commitments

- The name is **LiveRate**. The repo and folder are called Room_Pulse; the product is never called that.
- **Voice**: plain, short, everyday English; say what happens ("Saved as you tap", "Your answers are locked in"); no jargon, no hype. Explanations and errors say what to do next.
- **Originality**: LiveRate's own words, names, icons and artwork. Never another product's wording, labels, names, icons, art, colours or overall look (`test/originality.test.ts`), and no competitor names in code or comments (public repo). Illustrations are drawn in code; no third-party art.
- **Credit**: "Built and maintained by Pratheek B" sits in the home page footer only, nowhere else. Pratheek B is the sole author of the project.
- QR codes always sit on real white so every phone can scan them.

## Evidence on Hand

- Real product, live at liverate-beta.vercel.app, with templates (`lib/templates.ts`), 14 team activities (`lib/activities.ts`), feature lines (`lib/features.ts`) and the "See how it works" walkthrough drawn from the app's own screens.
- Real usage feedback, used as design input: a director who needed a phone call to build a presentation; "the home page looks too much overloaded"; animations called "janky, clanky, not smooth".
- Not on hand, and never to be invented: testimonials, customer logos, user counts, usage numbers, benchmarks against other tools, ratings, prices or plans.

## Product Principles

1. **Nothing between people and the first answer.** No sign-up to start, nothing to install for the audience, a code and a QR that work on any phone.
2. **Simpler than the alternatives.** Fewer visible controls beats more features; a first-time presenter builds without help, and every extra sits behind "More options".
3. **The room sees the same thing at the same time.** The big screen is the shared moment; phones stay in step without getting in the way, and remote people are never second-class.
4. **Honest by default.** Say who sees what, keep the privacy page true, never claim proof the product doesn't have.
5. **Phone first, always.** Every screen works at 390px (and down to 320px) as well as on a laptop or projector, with no sideways scrolling.

## Accessibility & Inclusion

- Text meets WCAG AA contrast in every slide design (4.5:1 for text, 3:1 for placeholders); plain designs keep contrast when colour is removed.
- Reduced motion is honoured everywhere: nothing slides, glides or bobs.
- Works one-handed on small phones (320px and up), with big tap targets for answers.
- Screen-reader labels on answer controls; errors and status are announced.
- Names on answers are opt-in per presentation, and an anonymous answer stays anonymous.
