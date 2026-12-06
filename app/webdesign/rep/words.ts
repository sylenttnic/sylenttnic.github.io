// The contractor portal's words (W529, owner-decisions row 135): written by the copywriter, verbatim from
// runs/contractor-portal/copy/W529-portal-words.json in sylentt-smb-site-generation (brief: W529-portal-words-brief.md beside it).
// W548's words (details.*) are verbatim from runs/contractor-portal/copy/W548-lead-page-words.json.
// W532's words (nav.playbook, signin.home_body, playbook.*) are verbatim from runs/contractor-portal/copy/W532-playbook-words.json.
// W545: the JSON files' "_source" notes are not copied here, because this object is served to the contractor's browser
// and a contractor reads nothing about the backend. Edit through the copywriter, never inline. These pages carry no customer-facing words: the owner only sees Stripe's
// Checkout, whose words are worker-reps/copy/checkout.json (decision-critic reviewed).
export const WORDS = {
  "app": {
    "name": "Sylentt Web Design field portal",
    "short_name": "Sylentt Web Design",
    "description": "Find nearby businesses, track your leads, build previews and close sales from your phone.",
    "nav_label": "Main sections",
    "nav": {
      "sweep": "Sweep",
      "leads": "Leads",
      "numbers": "Numbers",
      "playbook": "Playbook"
    },
    "sign_out": "Sign out",
    "loading": "Loading...",
    "retry": "Try again",
    "back": "Back",
    "error_generic": "Something went wrong. Try again.",
    "error_network": "Can't reach the portal. Check your connection and try again.",
    "signed_out_again": "You've been signed out. Sign in again to keep going."
  },
  "signin": {
    "meta_title": "Sign in | Sylentt Web Design",
    "title": "Sign in",
    "body": "Enter the email address Nic invited. We'll email you a link to sign in.",
    "email_label": "Email address",
    "submit": "Send sign-in link",
    "sending": "Sending...",
    "sent_title": "Check your email",
    "sent_body": "If that address has an account, a sign-in link is on its way. It works once, for 15 minutes.",
    "error_bad_email": "Enter a full email address, like name@example.com.",
    "error_too_many": "Too many tries. Wait a few minutes and try again.",
    "home_title": "You're signed in",
    "home_body": "Sweep to find businesses near you, work them in Leads, and see your totals in Numbers. The Playbook has what to say and how the sale works.",
    "signed_in_as": "Signed in as {email}"
  },
  "sweep": {
    "meta_title": "Sweep | Sylentt Web Design",
    "title": "Sweep",
    "intro": "Find businesses around where you're standing, easiest sales first.",
    "location_why": "Your phone will ask for your location once. It's used only for this search and isn't stored.",
    "radius_label": "How far to look",
    "radius_options": {
      "250": "250 m",
      "500": "500 m",
      "800": "800 m",
      "1000": "1 km",
      "2000": "2 km"
    },
    "button": "Sweep around me",
    "locating": "Finding your location...",
    "sweeping": "Looking for businesses...",
    "denied": "Location is blocked. Allow it for this site in your browser settings, then try again.",
    "unavailable": "Your phone couldn't find your location. Step outside or try again.",
    "results": "{n} businesses within {radius}",
    "results_one": "1 business within {radius}",
    "none": "Nothing found here. Try a bigger radius.",
    "view_label": "Show as list or map",
    "view_list": "List",
    "view_map": "Map",
    "map_label": "Businesses around you, with you in the middle and distance rings around you",
    "map_you": "You",
    "map_ring": "{d}",
    "ease": "Ease {score}",
    "ease_help": "Ease runs 0 to 100. Higher means the sale looks easier.",
    "distance": "{d} away",
    "rating": "{rating} stars, {reviews} reviews",
    "no_rating": "No Google rating yet",
    "no_score": "Ease not worked out yet",
    "claim": "Claim",
    "claiming": "Claiming...",
    "yours": "Yours",
    "taken": "Taken",
    "open": "Open lead",
    "directions": "Directions",
    "blocked": {
      "suppressed": "Can't be claimed: asked not to be contacted",
      "client": "Can't be claimed: already a Sylentt Web Design client",
      "forgotten": "Can't be claimed: asked to be forgotten",
      "other": "Can't be claimed"
    },
    "error_over_cap": "This month's sweep budget is used up. It resets on the 1st. Your earlier results and your leads still work.",
    "error_not_configured": "Sweeps aren't switched on yet.",
    "error_taken": "Someone else claimed this a moment ago."
  },
  "leads": {
    "meta_title": "Leads | Sylentt Web Design",
    "title": "Leads",
    "filters_label": "Show",
    "filters": {
      "all": "All",
      "due": "Follow-up due",
      "building": "Site building",
      "ready": "Preview ready",
      "sold": "Sold"
    },
    "search_label": "Search by name",
    "follow_ups_title": "Follow-ups due",
    "follow_up_due": "Due {date}",
    "list_title": "Your leads",
    "count": "{n} leads",
    "empty": "No leads yet. Run a sweep or add a business below.",
    "empty_filter": "No leads match this filter.",
    "claim_until": "Yours until {date}",
    "status": {
      "claimed": "Claimed",
      "building": "Site building",
      "ready": "Preview ready",
      "cannot_build": "Couldn't build",
      "pending": "Waiting for payment",
      "paid": "Paid"
    },
    "add_title": "Add a business with no Google listing",
    "add_body": "For a business you can't find in a sweep. Adding it claims it for you.",
    "add_name": "Business name",
    "add_phone": "Phone",
    "add_address": "Address",
    "add_submit": "Add and claim",
    "add_error_name": "Enter the business name."
  },
  "lead": {
    "meta_title": "Lead | Sylentt Web Design",
    "not_found": "This lead isn't yours, or it doesn't exist.",
    "call": "Call",
    "website": "Their website",
    "no_website": "No website",
    "directions": "Directions",
    "claimed_until": "Yours until {date}",
    "not_claimed": "You haven't claimed this business. Claim it to work it.",
    "claim": "Claim",
    "release": "Release claim",
    "release_confirm": "Release this lead? Other contractors will be able to claim it.",
    "release_yes": "Yes, release",
    "release_no": "Keep it",
    "log_title": "Log what happened",
    "kinds": {
      "visit": "Visited",
      "call": "Called",
      "note": "Note",
      "follow_up": "Follow up",
      "not_interested": "Not interested",
      "sale": "Sale paid",
      "build": "Build requested",
      "refund": "Refunded"
    },
    "log_note_label": "Note (optional)",
    "log_due_label": "Follow-up date",
    "log_submit": "Save",
    "logged": "Saved.",
    "history_title": "History",
    "history_empty": "Nothing logged yet.",
    "build_title": "Their site",
    "build_none": "No preview built yet.",
    "build_states": {
      "requested": "Requested",
      "fired": "Building, about 10 minutes",
      "ready": "Preview ready",
      "cannot-build": "Couldn't be built",
      "fire-failed": "The build request didn't go through. Try again."
    },
    "preview_link": "Open preview",
    "build_button": "Build their site",
    "close_title": "Sale",
    "close_needs_preview": "You can close the sale once the preview is ready.",
    "close_button": "Close the sale",
    "sale_states": {
      "pending": "Waiting for payment",
      "paid": "Paid",
      "refunded": "Refunded",
      "void": "Void"
    },
    "error_taken": "Another contractor claimed this a moment ago.",
    "error_bad_due": "Pick a valid follow-up date."
  },
  "details": {
    "meta_title": "Lead details | Sylentt",
    "open": "Full details",
    "back": "Back to lead",
    "loading": "Loading...",
    "not_found": "This lead isn't yours, or it doesn't exist.",
    "rating": "{rating} stars, {reviews} reviews",
    "stage_label": "Where the sale stands",
    "stages": {
      "contacted": "Contacted",
      "preview_built": "Preview built",
      "checkout_sent": "Payment link sent",
      "closed_won": "Sold",
      "closed_lost": "Not buying",
      "refunded": "Refunded",
      "none": "Not contacted yet"
    },
    "promised_label": "Price you promised",
    "promised_none": "No price promised yet",
    "follow_up_label": "Next follow-up",
    "follow_up_none": "No follow-up set",
    "follow_up_overdue": "Overdue since {date}",
    "preview_label": "Their preview",
    "preview_link": "Open preview",
    "preview_none": "No preview built yet.",
    "discuss_title": "What was discussed",
    "discuss_kinds": {
      "visit": "Visited",
      "call": "Called",
      "note": "Note"
    },
    "discuss_label": "What was said",
    "discuss_placeholder": "What they asked, what you said, what they decided",
    "discuss_submit": "Save",
    "discuss_saved": "Saved.",
    "discuss_empty": "Write what was said first.",
    "price_title": "Price you promised",
    "price_label": "Build fee ($)",
    "price_help": "The build fee you told the owner. It's not a payment and charges no one.",
    "price_submit": "Save price",
    "price_saved": "Price saved.",
    "price_band_warning": "{price} is outside the usual {min} to {max}. You can still go ahead.",
    "price_error": "Enter whole dollars above zero, for example 800.",
    "timeline_title": "What happened",
    "timeline_empty": "Nothing logged yet.",
    "kinds": {
      "visit": "Visited",
      "call": "Called",
      "note": "Note",
      "follow_up": "Follow up",
      "not_interested": "Not interested",
      "build": "Build requested",
      "sale": "Sale paid",
      "refund": "Refunded",
      "price": "Price promised",
      "office_note": "Note from the office"
    },
    "price_entry": "Promised {price}",
    "follow_up_entry": "Follow up on {date}",
    "from_office": "From the office",
    "as_of": "Can't reach the office right now. Showing what the portal had at {time}. Newer details show up once it's back.",
    "as_of_none": "Can't reach the office right now. Showing what the portal has saved. Newer details show up once it's back."
  },
  "build": {
    "meta_title": "Build | Sylentt Web Design",
    "title": "Build their site",
    "listing_body": "One tap builds it from its Google listing. The preview shows no price. It takes about 10 minutes, and you'll get an email when it's ready or if it couldn't be built.",
    "listing_button": "Build their site",
    "walkin_body": "This business has no Google listing, so the site is built only from what the owner tells you and the photos the owner agrees to.",
    "fields": {
      "trade": {
        "label": "Trade",
        "help": "For example, barber or plumber"
      },
      "city": {
        "label": "City",
        "help": "Where the business is"
      },
      "state": {
        "label": "State",
        "help": "2 letters, for example UT"
      },
      "phone": {
        "label": "Phone",
        "help": "The number customers call"
      },
      "address": {
        "label": "Address",
        "help": "Street address, if customers visit"
      },
      "service_area": {
        "label": "Service area",
        "help": "Towns or areas they work in"
      },
      "about": {
        "label": "About",
        "help": "In the owner's own words"
      },
      "hours": {
        "label": "Hours",
        "help": "Days and times they're open"
      },
      "since": {
        "label": "In business since",
        "help": "Year opened"
      },
      "services": {
        "label": "Services",
        "help": "One per line"
      }
    },
    "required": "(required)",
    "services_or_about": "Fill in services or about, or both.",
    "attest_owner_words": "The owner gave me these details for their site",
    "attest_no_listing": "This business has no Google listing",
    "photos_title": "Photos",
    "photos_body": "Take photos only with the owner's OK, and tick the box on each one.",
    "photo_add": "Take a photo",
    "photo_consent": "The owner said yes to this photo",
    "photo_consent_needed": "Tick the box before this photo is sent.",
    "photo_upload": "Send photo",
    "photo_uploading": "Sending...",
    "photo_uploaded": "Sent",
    "photo_remove": "Remove",
    "photo_alt": "Photo {n}",
    "submit": "Build their site",
    "submitting": "Sending...",
    "done_title": "Building now",
    "done_body": "It takes about 10 minutes. You'll get an email when it's ready or if it couldn't be built, and the lead card shows where it's at.",
    "errors": {
      "claim-first": "Claim this business first.",
      "blocked": "This business can't be claimed, so it can't be built.",
      "build-cap": "Today's build limit is reached. Try again tomorrow.",
      "build-not-configured": "Builds aren't switched on yet.",
      "owner-words-unconfirmed": "Tick the box to confirm the owner gave you these details.",
      "no-listing-unattested": "Tick the box to confirm this business has no Google listing.",
      "missing": "Fill in every required field.",
      "too-long": "One of the fields is too long. Shorten it.",
      "bad": "One of the fields isn't in the right form. Check it, for example the state.",
      "missing:services-or-about": "Fill in services or about, or both.",
      "images-only": "Only photos can be sent.",
      "too-large": "This photo is too large. Try another.",
      "upload-cap": "That's the most photos one build can take.",
      "owner-consent-required": "Tick that the owner said yes to this photo.",
      "trigger": "The build service didn't answer. Try again in a minute."
    }
  },
  "close": {
    "meta_title": "Close the sale | Sylentt Web Design",
    "title": "Close the sale",
    "kind_label": "What they're buying",
    "plan_label": "Plan",
    "plan_desc": "Build fee today, then $50.00 a month with the first month free, for 12 months. Build fee refundable on request within 14 days.",
    "outright_label": "Outright",
    "outright_desc": "Build fee only, no monthly charge, not refundable. Code handed over once paid, with a 30-day warranty on defects.",
    "fee_label": "Build fee ($)",
    "fee_help": "You set it. Your commission is a share of it.",
    "band_warning": "{fee} is outside the usual {min} to {max}. You can still go ahead.",
    "submit": "Make payment link",
    "submitting": "Making link...",
    "qr_label": "QR code that opens the payment page",
    "hand_over": "Let the owner scan this on their own phone, or send them the link.",
    "link_label": "Payment link",
    "copy": "Copy",
    "copied": "Copied",
    "text_link": "Text it",
    "share": "Share",
    "link_until": "The link works until {date}",
    "reissue": "Make a new link",
    "waiting": "Waiting for the owner to pay. This page updates by itself.",
    "paid_title": "Paid",
    "paid_body": "Your commission is held until the 14-day refund window closes.",
    "confirm_title": "Confirm you met the owner",
    "confirm_body": "Tap once you've met the business owner in person. It's part of how the owner's account is opened. You only do this once.",
    "confirm_button": "Confirm I met the owner",
    "confirmed": "Confirmed {date}",
    "already_sale": "This lead already has a sale.",
    "errors": {
      "preview-first": "Wait until the preview is ready.",
      "sale-exists": "This lead already has a sale.",
      "claim-first": "Claim this business first.",
      "bad-fee": "Enter the build fee in dollars, for example 800.",
      "blocked": "This business can't be claimed, so it can't be sold.",
      "sale-paid": "Already paid. No new link needed."
    }
  },
  "numbers": {
    "meta_title": "My numbers | Sylentt Web Design",
    "title": "My numbers",
    "period": "All time",
    "contacts": "Businesses contacted",
    "previews": "Previews built",
    "sales": "Sales paid",
    "fees": "Build fees on paid sales",
    "commission_title": "Commission",
    "held": "Held",
    "held_help": "Waiting for the 14-day refund window to close.",
    "payable": "Payable",
    "payable_help": "Window closed. Nic pays this to you.",
    "paid": "Paid",
    "paid_help": "Nic has recorded this as paid to you.",
    "follow_ups_title": "Follow-ups due",
    "follow_ups_empty": "No follow-ups due."
  },
  "playbook": {
    "meta_title": "Playbook | Sylentt Web Design",
    "version_line": "You're reading {version}, updated {date}.",
    "open_all": "Show all answers",
    "close_all": "Hide all answers"
  }
} as const;
