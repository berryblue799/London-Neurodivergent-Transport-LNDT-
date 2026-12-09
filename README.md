# London Neurodivergent Transport (LNDT)

A prototype journey companion for neurodivergent commuters in London, built for the BM3103 New Venture Creation module at Bayes Business School (City St George's, University of London).

**Live site:** https://london-neurodivergent-transport-lndt.netlify.app

LNDT combines two ideas:

- **Community feed:** commuters post live reports of crowding, noise and other issues on specific stations, lines and buses, and others confirm or dispute them with upvotes and downvotes.
- **Personal feedback loop:** after each journey, users rate how it went, which line they took and what bothered them, and LNDT turns those ratings into personal advice, such as calmer times, lines or routes.

## Try it

- **Reload the page to see a different user.** Each visit creates a new sample profile with its own journey history and things that bother them (crowds, noise, heat, delays and more), so the personal insight at the top changes every time.
- **Tap "Why am I seeing this?"** to see which ratings the insight is based on.
- **Rate a journey** on Rate Your Journey, then go back to Near You. Rate one line highly a few times and it becomes your "best bet".
- **Plan a route** to any London address or postcode to get a real TfL journey, drawn like a Tube map, with live reports along the way.
- **Switch area** at the top to see seven sample parts of London.

Ratings and reports are not saved between visits, as this is a prototype.

## Features

- **Near You:** a personal insight based on the time of day and your own ratings, a route planner with real TfL journeys, and next departures with reports attached to the right bus or train
- **Report:** say whether you are on a platform or on board, pick the line and the vehicle, and describe the issue
- **Rate Your Journey:** rate the trip from 1 to 5, the line you took and what bothered you
- **Simulated users:** as there are no real users yet, simulated commuters post and vote on reports so the page looks like a busy live service

## How it is built

- `index.html`: the whole web app in one file (HTML, CSS and JavaScript, no framework)
- `netlify/functions/route.mjs`: a small serverless function that asks TfL's Journey Planner API for real routes to any London address, keeping the API key private

Hosted on Netlify, which redeploys automatically on every push to `main`.

