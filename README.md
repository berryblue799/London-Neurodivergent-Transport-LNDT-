# London Neurodivergent Transport (LNDT)

A prototype journey companion for neurodivergent commuters in London, built for the BM3103 New Venture Creation module at Bayes Business School (City St George's, University of London).

**Live site:** https://london-neurodivergent-transport-lndt.netlify.app

LNDT combines two ideas:

- **Community feed:** commuters post live reports of crowding, noise and other issues on specific stations, lines and buses, and others confirm or dispute them with upvotes and downvotes.
- **Personal feedback loop:** after each journey, users rate how it went, which line they took and what bothered them, and LNDT turns those ratings into personal advice, such as calmer times, lines or routes.

## Try it

- **Tap "Use my location"** to see the real stations and bus stops around you, with live departure times from TfL.
- **Reload the page to see a different user.** Each visit creates a new sample profile with its own journey history and things that bother them (crowds, noise, heat, delays and more), so the personal insight at the top changes every time.
- **Tap "Why am I seeing this?"** to see which ratings the insight is based on.
- **Rate a journey** on Rate Your Journey, then go back to Near You. Rate one line highly a few times and it becomes your "best bet".
- **Plan a route** to any London address or postcode for a real TfL journey from where you are, drawn like a Tube map.
- **No location?** Pick one of seven demo areas instead.

Reports and ratings come from simulated users and are not saved between visits, as this is a prototype.

## How it is built

- `index.html`: the whole web app in one file (HTML, CSS and JavaScript, no framework)
- `netlify/functions/near.mjs`: finds the stops near you and their live arrivals using TfL's Unified API
- `netlify/functions/route.mjs`: plans journeys to any London address using TfL's Journey Planner

Both functions keep the TfL API key private. Hosted on Netlify, which redeploys automatically on every push to `main`.
