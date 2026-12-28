// The page's words (copywriter, row 58 (d); decision-critic checked); W296 sign-in words: runs/client-launch/copy/W296-signin-words.md in sylentt-smb-site-generation; W333 redirect link: runs/client-launch/copy/W333-signin-redirect-words.md; W543 notme_done and confirm_failed bodies, true for a cold and a contractor-sold customer alike: runs/contractor-portal/copy/W543-words.json; W557 notme_live and notme_ended: runs/contractor-portal/copy/W557-notme-words.json. W600 notme_live_quiet (notme_live less "Nic is told", for a click Nic is not told about): runs/contractor-portal/copy/W600-notme-live-quiet-words.json. Edit through the copywriter, never inline.
export const WORDS = {
  "arrived": {
    "title": "One click left, in your business's own inbox",
    "body": "We are sending a one-click confirmation to the email address your business lists publicly, on its own site or listing. We only put a site live for the business itself, so we ask the business first.",
    "preview_note": "Until that click, your site stays an unlisted preview, hidden from search engines.",
    "free_note": "Your first 30 days are free. If nobody confirms, nothing is charged.",
    "no_email_title": "No email yet?",
    "no_email": "Check the inbox of your business's public address, and its spam folder. Still nothing? Write to support@sylentt.com and say which business it is."
  },
  "confirming": {
    "title": "Confirming",
    "body": "One moment while we check your link."
  },
  "confirm_failed": {
    "title": "That link did not work",
    "body": "It may have expired, been used already, or not be valid. If nobody has confirmed, a reminder goes on day 7 to the same address this link was sent to. You can also write to support@sylentt.com with the business name."
  },
  "verified_multi": {
    "title": "Thanks for confirming. Which design is your site?",
    "body": "Your preview has several designs. Pick the ONE that becomes your site. Once you pick, we check the site's facts one last time, then the other designs and the preview bar go and the site goes public, usually within 2 business days, unless the design you pick holds a section marked as a sample: that waits for your own details, or for you to ask us to take it out. A later design change is a change request.",
    "design_label": "Design {n}",
    "look_again": "Look again",
    "use_button": "Use this design",
    "picked": "You picked Design {n}. It becomes your site."
  },
  "verified_single": {
    "title": "Thanks for confirming",
    "body": "Your preview has one design, so there is nothing to pick. It becomes your site. If it holds a section marked as a sample, it goes public once you send your own details for that section or ask us to take it out."
  },
  "next_steps": {
    "title": "What comes next",
    "intro": "Your site goes public after the pick, or, if it holds a section marked as a sample, once you have replaced that section or asked us to take it out. We will email you three short things:",
    "items": [
      {
        "label": "Your domain",
        "body": "Already have one? Once your site is public, type it at sylentt.com/webdesign/domain/ to see the two changes to make. That page shows you how to sign in, if needed. Need a new one? Write to support@sylentt.com and say which business it is. We register it in your business's name after your first successful payment."
      },
      {
        "label": "Where form messages go",
        "body": "What visitors write in your site's form comes to the address that confirmed your business."
      },
      {
        "label": "First fixes and photos",
        "body": "Wording, hours, services, your own photos, colours, fonts, layout, or another of your designs. Send as many as you like during your free 30 days; most are live within 2 business days. After that, the plan covers unlimited content changes: your wording, details and own photos."
      }
    ],
    "outro": "Our follow-up email links to your account page, where you ask for fixes and photos."
  },
  "notme_done": {
    "title": "Cancelled",
    "body": "The plan is cancelled at once, and your preview is exactly as it was. Nothing more is charged. If you paid a build fee and cancelled within 14 days of paying, it is refunded in full to the card that paid it, and Stripe says a refund takes 5 to 10 business days to reach the card. If it was more than 14 days, the fee is not refunded automatically: reply to the email this link came in, and Nic decides."
  },
  "notme_failed": {
    "title": "We could not cancel from this link",
    "body": "The link may have expired or been used already. To cancel, write to support@sylentt.com and say which business it is."
  },
  "notme_live": {
    "title": "Your site is already live",
    "body": "Your site is already live, so this link did not cancel anything. Nic is told that you clicked it. If something is wrong, reply to the email this link came in."
  },
  "notme_live_quiet": {
    "title": "Your site is already live",
    "body": "Your site is already live, so this link did not cancel anything. If something is wrong, reply to the email this link came in."
  },
  "notme_ended": {
    "title": "Your plan has already ended",
    "body": "Your plan has already ended, so there was nothing for this link to cancel. If something is wrong, reply to the email this link came in."
  },
  "no_preview": {
    "title": "Which business is this for?",
    "body": "We could not tell which business this plan is for. Tell us and we will find its preview.",
    "field_label": "Business name and city",
    "button": "Find my preview"
  },
  "error_generic": {
    "title": "Something went wrong on our side",
    "body": "Try again in a minute. If it keeps happening, write to support@sylentt.com and say which business it is."
  },
  "signing_in": {
    "title": "Signing you in",
    "body": "One moment while we check your link."
  },
  "signin_failed": {
    "title": "That sign-in link did not work",
    "body": "It may be more than an hour old, been used already, or not be valid. You can ask for a new link on this page (we send at most one in 24 hours), or write to support@sylentt.com and say which business it is."
  },
  "signin_ask": {
    "title": "Already clicked the confirmation link? Sign back in",
    "body": "Enter the email address your business confirmed with, and we will send a sign-in link to that address.",
    "field_label": "Email address your business confirmed with",
    "button": "Email me a sign-in link",
    "sent": "If that address is the one your business confirmed with, a sign-in link is on its way. It works once, for one hour. Check your spam folder too. We send at most one link in 24 hours, so if you asked in the last 24 hours, look for that email. Stuck? Write to support@sylentt.com and say which business it is.",
    "invalid_email": "Enter a full email address, like name@example.com."
  },
  "signin_redirect": {
    "link_label": "Go to your account"
  },
  "signed_in": {
    "title": "You are signed in",
    "body": "You stay signed in on this tab for up to 24 hours, or until you close it."
  }
} as const;
