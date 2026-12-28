// The account page's words (copywriter, rows 58 (d) and 118; the Undo words (W300): runs/client-launch/copy/W300-undo-words.md, decision-critic APPROVE WITH CONDITIONS 2026-11-27, C1 to C3 and F4 taken verbatim; the chat's undo_pending line, Revision 2, APPROVE WITH CONDITIONS, condition 1 taken verbatim (runs/client-launch/checks/W300-undo-words-critic.md); decision-critic REJECT B1 to B4 replacements taken, 2026-11-11): runs/client-launch/copy/W296-account-words.md in sylentt-smb-site-generation. Edit through the copywriter, never inline. The billing section (W307, row 119): runs/client-launch/copy/W307-billing-words.md, decision-critic APPROVE 2026-11-12 with its two replacements taken. The chat panel (W311, row 118): runs/client-launch/copy/W311-chat-words.md, decision-critic APPROVE WITH FINDINGS 2026-11-12, B1 to B4 and F1 to F3 taken (runs/client-launch/checks/W311-chat-critic.md). The photo words (W318, row 118): runs/client-launch/copy/W318-photo-words.md. The not-taken line (W317, row 118): runs/client-launch/copy/W317-not-taken-words.md. The kind labels and kinds_changed (W401 (4)): runs/client-launch/copy/W401-kind-words.md, decision-critic APPROVE WITH CONDITIONS 2026-11-19 (runs/client-launch/checks/W401-kind-words-critic.md), condition 2's replacement taken verbatim, condition 1 in chat-logic.ts kindOf. The guard-refused item marks (W370 (3)): runs/client-launch/copy/W370-words-refused-draft.md Revision 5, after decision-critic APPROVE WITH CONDITIONS on Revision 4 (runs/client-launch/checks/W370-words-refused-critic.md). The sample notice (W417, owner-decisions row 129 (k)): studio/sample-menu-words-draft.md C5, approved as drafted, the sample-needed email's words less what a page has no use for (see sample._source). Start paying now (W34, row 58 (e), row 131): runs/client-launch/copy/W34-start-paid-words.md, decision-critic APPROVE WITH CHANGES 2026-11-24 (runs/client-launch/checks/W34-start-paid-words-critic.md), its rewordings taken; ships only with the N171 terms lines in one act (C4).
export const WORDS = {
  "meta": {
    "title": "Your account | Sylentt",
    "description": "Your Sylentt account: your site, your plan and the changes you have asked for."
  },
  "signed_out": {
    "title": "Sign in to see your account",
    "body": "This page shows your site and your changes only on a tab where you are signed in. A sign-in lasts up to 24 hours, or until you close the tab. To sign in again, ask for a sign-in link on the welcome page.",
    "link_label": "Get a sign-in link"
  },
  "loading": {
    "title": "Loading your account"
  },
  "header": {
    "title": "{name}: your account",
    "title_no_name": "Your account"
  },
  "signed_in": {
    "body": "You stay signed in on this tab for up to 24 hours, or until you close it."
  },
  "site": {
    "heading": "Your site",
    "design_label": "Design {n}",
    "link_label": "Open your site",
    "not_yet": "Your site is being set up. Its address will show here once it is ready."
  },
  "plan": {
    "heading": "Your plan",
    "trial": "Free trial. It ends on {date}.",
    "paying": "You are on the paid monthly plan.",
    "unknown": "Your plan details are not showing here yet."
  },
  "changes": {
    "heading": "Your changes",
    "empty": "No changes to show yet.",
    "asked_on": "Asked {date}",
    "states": {
      "confirmed": "Received, not made yet",
      "ready": "Made and checked, not live yet",
      "done": "Live",
      "undone": "Put back as it was",
      "stuck": "Not made yet.",
      "over-limit": "Not made, because the plan had a monthly limit when you sent it. We kept it. To have it made now, ask for it again.",
      "quoted": "Outside the plan, so not made. It needs a quote, and we will email you about it."
    },
    "states_part": {
      "ready": "Made and checked, not live yet, apart from the photos marked not used below",
      "done": "Live, apart from the photos marked not used below"
    },
    "states_part_items": {
      "ready": "Made and checked, not live yet, apart from the parts marked not made below",
      "done": "Live, apart from the parts marked not made below"
    },
    "states_part_both": {
      "ready": "Made and checked, not live yet, apart from the parts marked not made and the photos marked not used below",
      "done": "Live, apart from the parts marked not made and the photos marked not used below"
    },
    "refused": {
      "mark": "Not made. {reason}",
      "ask": "If you would like to know more, email support@sylentt.com.",
      "join": {
        "one": "We do not add that to your site from a change request.",
        "many": "We do not add these to your site from a change request."
      },
      "reasons": {
        "licensed": {
          "saw": "It mentions a license or being licensed, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions a license or being licensed."
        },
        "certified": {
          "saw": "It mentions a certification or being certified, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions a certification or being certified."
        },
        "insured": {
          "saw": "It mentions insurance or being insured, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions insurance or being insured."
        },
        "bonded": {
          "saw": "It mentions being bonded, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions being bonded."
        },
        "accredited": {
          "saw": "It mentions an accreditation or being accredited, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions an accreditation or being accredited."
        },
        "award": {
          "saw": "It mentions an award, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions an award."
        },
        "rating": {
          "saw": "It mentions a rating or stars, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions a rating or stars."
        },
        "review_count": {
          "saw": "It mentions reviews on Google, Yelp or Facebook, or a number of reviews, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions reviews on Google, Yelp or Facebook, or a number of reviews."
        },
        "superlative": {
          "saw": "It uses a word such as best, number one or leading, which we do not add to your site from a change request.",
          "next": "Please send it again without that word.",
          "saw_short": "It uses a word such as best, number one or leading."
        },
        "guarantee": {
          "saw": "It mentions a guarantee or a warranty, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "It mentions a guarantee or a warranty."
        },
        "testimonial": {
          "saw": "It mentions a testimonial, a review or what customers say, or quotes someone. The only reviews we put on your site are real ones, posted publicly by the people who wrote them, in their own words.",
          "next": null
        },
        "other_business": {
          "saw": "Some of its words read as a mention of another business, or a comparison with one, which we do not add to your site from a change request.",
          "next": null,
          "saw_short": "Some of its words read as a mention of another business, or a comparison with one."
        },
        "instruction": {
          "saw": "Some of its words read as an instruction to our system, or as code, rather than as words for your site.",
          "next": null
        },
        "new_feature": {
          "saw": "It mentions a new page, or a feature such as booking, payments, a shop or a blog. A change request does not add those.",
          "next": null
        },
        "other": {
          "saw": "We could not make it from this request.",
          "next": null
        },
        "post_trial": {
          "saw": "It is a change to the colours, fonts or layout, or a switch to another of the designs we built for you. After the free 30 days, your plan covers changes to the wording, details and photos, not these, so we did not make it and nothing was charged for it. These are quoted separately.",
          "next": null
        },
        "fact_wall": {
          "saw": "We could not make it in a way that keeps your site to what you have told us or what your business's own listing or website shows, so we left it out rather than put something on your site that might not be true.",
          "next": null
        }
      }
    },
    "not_used": {
      "place": "Not used: {photo_ref}, for {place}. {reason}",
      "no_place": "Not used: {photo_ref}. {reason}",
      "photo_ref_one": "the photo you sent",
      "photo_ref_many": "photo {n} of the {count} you sent",
      "places": {
        "hero": "the main picture at the top",
        "gallery": "the gallery"
      },
      "reasons": {
        "too_small": "It is too small for {place}: it needs at least {width} x {height} pixels. Please send a larger copy, such as the original from your phone or camera.",
        "too_small_no_numbers": "It is too small for {place}. Please send a larger copy, such as the original from your phone or camera.",
        "too_small_no_place": "It is too small to use on your site. Please send a larger copy, such as the original from your phone or camera.",
        "other": "We could not use it on your site. If you would like to know more, email support@sylentt.com."
      }
    }
  },
  "ask": {
    "heading": "Ask for a change",
    "body": "Email support@sylentt.com and say which business it is."
  },
  "start_paid": {
    "heading": "Start paying now",
    "offer": "Your free trial runs to {date}. If you would rather start paying now, you can end your free days early.",
    "button_label": "End my free days and pay now",
    "confirm": {
      "title": "End your free days now?",
      "charge": "We charge the first $9.99 plus any applicable tax as soon as your request reaches Stripe.",
      "ends": "Once that payment goes through, your free days end then instead of on {date}, and the plan renews each month until you cancel.",
      "tweaks": "Your unlimited tweaks end with your free days. From then on, the plan covers unlimited content changes: the wording and details, and your own photos. Changes to colours, fonts or layout, or a switch to another of the designs we built for you, are then quoted separately.",
      "not_through": "If the payment does not go through, nothing changes.",
      "card": "The payment needs a card on your billing page. If you have not added one, add it there first with the button under Your billing.",
      "cancel": "You can still cancel any time from your billing page. Cancelling then takes effect at the end of the month you have paid for, and monthly payments are not refunded as a matter of course.",
      "confirm_button": "Yes, end my free days and pay now",
      "back_button": "Keep my free days"
    },
    "sending": "Sending your request.",
    "pending": "We have your request. It goes to Stripe next, and the answer shows here once our system has recorded it. Pressing the button again does not ask twice. If no answer shows here by tomorrow, email support@sylentt.com and say which business it is.",
    "results": {
      "ended": "You are on the paid monthly plan. Your first payment went through, and your free days have ended.",
      "processing": "We asked Stripe to start your paid plan, but its answer did not show whether your first payment went through. To find out where it stands, email support@sylentt.com and say which business it is.",
      "declined": "Your payment did not go through, so nothing changed: nothing was charged, and your free trial still runs to {date}. To try again, check your card or add another on your billing page, then press End my free days and pay now. Or keep your free days: you do not need to do anything.",
      "no-card": "There is no card on your billing page yet, so nothing changed: nothing was charged, and your free trial still runs to {date}. To start paying now, add a card with the button under Your billing, then come back and press End my free days and pay now again. Adding a card does not end your free days on its own.",
      "not-in-trial": "Our records show your plan is no longer in its free 30 days, so this request changed nothing and charged nothing. Your plan above shows where it stands.",
      "refused": "Your request did not go through, and we have been told. Nothing was charged for it, and your plan has not changed. Please try again later, or email support@sylentt.com."
    },
    "press": {
      "not_ready": "Your plan details are not showing here yet, so this cannot start. Please try again later, or email support@sylentt.com.",
      "not_available": "This button is not switched on yet. Your free trial runs to {date} as before.",
      "failed": "That did not go through. Please try again, or email support@sylentt.com."
    }
  },
  "billing": {
    "heading": "Your billing",
    "body": "Add or change your card, or cancel your plan, on your billing page. Stripe runs that page, and it has a link back here.",
    "button_label": "Open your billing page",
    "opening": "Opening your billing page.",
    "not_ready": "Your billing details are not showing here yet. Please try again later, or email support@sylentt.com.",
    "not_available": "This button is not switched on yet. You can still reach your billing page from {login_link} with the email address you started the plan with, or email support@sylentt.com.",
    "login_link_label": "Stripe's billing sign-in page",
    "failed": "Your billing page did not open. Please try again, or email support@sylentt.com."
  },
  "sample": {
    "_source": "W417 (owner-decisions row 129 (k)): the sample-needed notice, studio/sample-menu-words-draft.md C5 in sylentt-smb-site-generation, approved as drafted; the same words as the email (runs/clients/email-templates.json sample-needed), less its greeting, its thanks, its 'reply to this email' clause and its sign-off, which a page has no use for",
    "body": "The design you chose holds a section marked as a sample: {sample_words}. It holds placeholders, not your details, so the site waits for you before it goes public.",
    "next": "Send us your own on your account page, or tell us to take the section out. Most changes are live within 2 business days.",
    "words": {
      "menu": "your menu, with placeholder dishes and prices",
      "other": "placeholder words for your kind of business",
      "both": "placeholder words for your kind of business, and your menu, with placeholder dishes and prices"
    },
    "plural": {
      "_source": "W427 (2): a design holding several samples; runs/client-launch/copy/W427-sample-plural-words.md in sylentt-smb-site-generation, decision-critic APPROVE (runs/client-launch/checks/W427-critic.md)",
      "body": "The design you chose holds sections marked as samples: {sample_words}. They hold placeholders, not your details, so the site waits for you before it goes public.",
      "next": "For each one, send us your own on your account page, or tell us to take the section out. Most changes are live within 2 business days."
    }
  },
  "lag": "This page is not always up to date. Changes asked for by email are not listed here.",
  "undo": {
    "button": "Undo this change",
    "confirm_question": "Undo this change and put that part of your site back as it was before it?",
    "confirm_yes": "Yes, undo it",
    "confirm_no": "No, keep it",
    "asked": "Undo asked for, and on its way. It is made and checked like any change before it goes live. No email is sent for an undo; once it is live, this change shows as Put back as it was. Please wait until then before you ask for another change.",
    "not_latest": "Only your latest change can be undone, and this is not your latest one. You can ask for a new change, or email support@sylentt.com.",
    "not_live": "This change cannot be undone now: it is not live, or it has already been put back as it was.",
    "ended": "Your plan has ended, so this change cannot be undone. If you think that is wrong, email support@sylentt.com and say which business it is.",
    "nothing": "There is no change to undo. If you think that is wrong, email support@sylentt.com and say which business it is.",
    "failed": "We could not confirm your undo was asked for. Please try again later, or email support@sylentt.com."
  },
  "chat": {
    "photos": {
      "heading": "Your photos",
      "intro": "Attach your own photos and say what each one is for. No photo is uploaded until you press Send these changes.",
      "file_label": "Choose photos (JPEG, PNG or WebP, up to 25 MB each)",
      "place_label": "What this photo is for (we check it is large enough)",
      "place_hero": "The main picture at the top",
      "place_gallery": "The gallery",
      "remove_label": "Remove this photo",
      "mine_label": "These are my own photos.",
      "uploading": "Uploading your photos.",
      "row_mark": "Please check this photo.",
      "also": "Photos {list} in your list have the same problem.",
      "also_one": "Photo {list} in your list has the same problem.",
      "errors": {
        "mine_needed": "Please tick the box to confirm these are your own photos, then press Send these changes again.",
        "photo_needed": "The list above includes a photo change, but no photo is attached. Please attach the photo, or write again below to take the photo change off the list.",
        "too_many": "You can attach up to 20 photos to one request. Please remove some, then press Send these changes again. You can send the rest in a new request.",
        "too_small": "Photo {n} in your list ({file}) is too small for where you chose ({place}): it needs at least {width} x {height} pixels. Your changes were not sent. Please attach a larger copy of it, or remove it.",
        "empty": "Photo {n} in your list ({file}) is an empty file, so your changes were not sent. Please check it has finished saving or downloading, then attach it again, or remove it.",
        "unreadable": "We could not read the size of photo {n} in your list ({file}), so your changes were not sent. Please save it again as a JPEG, PNG or WebP and attach it again, or email it to support@sylentt.com.",
        "wrong_type": "Photo {n} in your list ({file}) could not be read as a JPEG, PNG or WebP file, so your changes were not sent. Please save it in one of those formats and attach it again, or email it to support@sylentt.com.",
        "too_big": "Photo {n} in your list ({file}) is over 25 MB, so your changes were not sent. Please attach a smaller copy of it, or remove it.",
        "daily_limit": "Your site has reached today's limit of 30 photo uploads, so your changes were not sent. Please try again tomorrow, or email support@sylentt.com.",
        "failed": "Photo {n} in your list ({file}) did not go through, so your changes were not sent. Please press Send these changes again, or email support@sylentt.com."
      }
    },
    "intro": "Tell us what you want changed on your site. Our system lists the changes it understood, and nothing is asked for until you press Send these changes. You can also email support@sylentt.com and say which business it is.",
    "input_label": "What do you want changed?",
    "placeholder": "Change our Saturday hours to 8 till noon, and add drain cleaning to our services.",
    "send_label": "Send message",
    "sending": "Reading your message.",
    "reply_label": "A reply to your message",
    "proposal_heading": "Changes we understood",
    "out_of_scope_heading": "We cannot do these here",
    "questions_heading": "Questions for you",
    "proposal_note": "Nothing is asked for until you press Send these changes. To change this list, write again below.",
    "design_swap_note": "Switching designs: the corrections we have recorded to your words and details, such as hours, services and descriptions, are applied to the new design, so nothing you corrected comes back. Any changes to your current design's colours or fonts do not carry over.",
    "new_work_note": "The plan does not cover new pages or new features, in your free 30 days or after. For anything marked \"Outside the plan: asks for a quote\", pressing Send these changes asks us for a quote and does not start any work. Nothing is charged for it unless you agree to a price first.",
    "confirm_label": "Send these changes",
    "preview_label": "Preview these changes",
    "preview_heading": "Your home page, with the changes we can show",
    "preview_note": "This is a preview only: it is not on your live site, and looking at it sends nothing. It does not show a new photo, a change of colours or fonts, a switch to another design, or any change marked Not shown in the preview, and every change is still checked before it goes live, so your live site may differ from it.",
    "preview_not_shown": "Not shown in the preview",
    "preview_close": "Close the preview",
    "preview_failed": "We could not make a preview right now. Your list of changes still stands, and you can still press Send these changes.",
    "confirming": "Sending your changes.",
    "confirmed": "Received. It shows under Your changes once our system has recorded it. If it does not, email support@sylentt.com.",
    "new_label": "Start a new request",
    "too_long": "That message is over 2,000 characters. Please make it shorter, or email support@sylentt.com.",
    "paused": "Asking here is paused for your site. Please email support@sylentt.com with what you want changed.",
    "daily_limit": "You have reached today's message limit for your site. Please try again tomorrow, or email support@sylentt.com.",
    "not_available": "We cannot answer right now. Please try again later, or email support@sylentt.com.",
    "not_understood": "We could not turn that message into a change. Please try saying it another way, or email support@sylentt.com.",
    "refused": "We will not act on that message. If it is a real change to your site, please email support@sylentt.com.",
    "confirm_failed": "That did not go through. Please press Send these changes again, or email support@sylentt.com.",
    "nothing_to_send": "There is nothing to send yet. Write what you want changed first.",
    "kinds": {
      "words": "Words and details",
      "removal": "Taking words off",
      "photo": "Your photo",
      "colours": "Colours",
      "fonts": "Fonts",
      "layout": "Moving or hiding sections",
      "design-swap": "Switching designs",
      "new-work": "Outside the plan: asks for a quote"
    },
    "kinds_changed": "The list above is not the latest one our system holds, so your changes were not sent. Please write again below and we will show you the up-to-date list, or email support@sylentt.com.",
    "not_taken": "We did not take this request, so nothing will be changed from it: our records do not show your plan as in its free 30 days or paid. If that is wrong, or you have just paid, please email support@sylentt.com and say which business it is.",
    "failed": "That did not go through. Please try again, or email support@sylentt.com.",
    "undo_pending": "Your changes were not sent, so nothing will be changed from them: your undo is still on its way. Once your latest change shows as Put back as it was, please write what you want changed again below. If you think that is wrong, email support@sylentt.com and say which business it is."
  },
  "registrant": {
    "heading": "Who your domain is registered to",
    "why": "We register {name} in your business's name, so the registration needs your business's details. Fill these in once; we use them when we register {name} after your first successful payment, if it can still be registered then.",
    "where_it_goes": "We give these details to Cloudflare, the registrar, to register your domain.",
    "fields": {
      "organization": {
        "label": "Business legal name",
        "hint": "The name your business is legally registered under. It can differ from the name on your sign."
      },
      "name": {
        "label": "Your name",
        "hint": "The owner's name, first and last."
      },
      "email": {
        "label": "Email address",
        "hint": "Use an address you check. The registrar may send a confirmation email to it, and you need to click the link in it. If it is not clicked in time, the registrar puts the domain on hold and your site stops showing at it until it is."
      },
      "phone": {
        "label": "Phone number",
        "hint": "A US number with its area code. It may be shown in the domain's public record, so give your business's number."
      },
      "street": {
        "label": "Street address",
        "hint": "Your business's address."
      },
      "city": {
        "label": "City"
      },
      "state": {
        "label": "State",
        "hint": "Two letters, such as UT."
      },
      "postal_code": {
        "label": "ZIP code"
      }
    },
    "save_button": "Save these details",
    "sending": "Saving your details.",
    "saved": {
      "title": "Your details are saved",
      "body": "They are on file for {name}. You can change them until we start registering {name}: fill in the form again and save, and the new details replace the old ones.",
      "change_button": "Change these details"
    },
    "started": {
      "title": "We have started registering {name}",
      "body": "We are using the details you gave us, so they can no longer be changed on this page. The registrar may email a link to the address you gave, to confirm it. If you get that email, click the link in it. Check your spam folder too. Once {name} is recorded as registered, this page will say so. If something in your details is wrong, email support@sylentt.com and say which business it is."
    },
    "stalled": {
      "title": "We cannot yet confirm that {name} is registered",
      "body": "We started registering {name} at least two days ago, and this page has no record that it was completed. It may not have gone through. The registrar may have emailed a link to the address you gave, to confirm it. If you find that email, click the link in it. Check your spam folder too. That does not mean you did anything wrong. While your plan is running, anything else is ours to sort out: our system reports it to us. You have not been charged anything extra for the domain, and this does not take your site down. If you have a question, or something in your details is wrong, email support@sylentt.com and say which business it is."
    },
    "bought": {
      "title": "{name} is registered",
      "body": "Your domain is registered in your business's name, so the details you gave can no longer be changed on this page. If something in them is wrong, email support@sylentt.com and say which business it is."
    },
    "errors": {
      "registrant-organization": "Enter your business's legal name: up to 100 characters, with no < or >.",
      "registrant-name": "Enter your name: up to 100 characters, with no < or >.",
      "registrant-email": "Enter a full email address, such as you@yourbusiness.com.",
      "registrant-phone": "Enter a US phone number with its area code: 10 digits, with or without a 1 in front.",
      "registrant-address": "Enter both the street address and the city: up to 200 characters for the street and 80 for the city, with no < or >.",
      "registrant-state": "Enter the state as its two-letter code, such as UT. DC and PR (Puerto Rico) work too.",
      "registrant-postal-code": "Enter a 5-digit ZIP code, or a ZIP+4 such as 84333-1234.",
      "registrant-country": "We can only register a domain to a business with a US address.",
      "no-pick": "Pick a name for your domain first, then fill in these details.",
      "already-registered": "Your domain is already registered, so these details can no longer be changed here. If something in them is wrong, email support@sylentt.com and say which business it is.",
      "registration-in-progress": "These details were not saved, because we have started registering your domain with the details already on file, and those can no longer be changed here. If something in them is wrong, email support@sylentt.com and say which business it is.",
      "signed-out": "You are signed out, so your details were not saved. Ask for a sign-in link on the welcome page, then fill in the form again.",
      "failed": "That did not go through, so your details were not saved. Please try again, or email support@sylentt.com."
    }
  },
  "new_domain": {
    "heading": "A new domain name",
    "ask": {
      "body": "Need a domain name for your site? Ask us to look some up. We make them from your business's name and city, and show you the ones that can be registered for $20.00 or less, both for the first year and for renewal. You pick one. We register it in your business's name after your first successful payment, if it is still available then and still within that price limit.",
      "have_one": "Already have a domain? Keep it, and connect it at sylentt.com/webdesign/domain/ instead.",
      "button": "Look up names for my business"
    },
    "asking": "Sending your request.",
    "looking": {
      "title": "We are looking up names",
      "body": "We have your request. Names are looked up once a day, so the answer usually shows here by the next day. Come back to this page to see it. If nothing shows after a few days, write to support@sylentt.com and say which business it is."
    },
    "none": {
      "title": "We did not find a name to offer",
      "body": "None of the names we looked up from your business's name and city could be offered. We offer only .com, .net, .co and .org names that can be registered for $20.00 or less, both for the first year and for renewal. To ask about another name, write to support@sylentt.com and say which business it is."
    },
    "choose": {
      "title": "Pick your domain name",
      "body": "When we last checked, the registrar said each of these names could be registered. The prices are the registrar's. Your plan includes the domain, so we do not charge you separately for it. Nothing is registered when you pick, and picking does not reserve the name. We register it after your first successful payment, if it is still available then and still $20.00 or less for the first year and for renewal. You can pick a different one until we start registering it.",
      "first_year": "First year: {price}",
      "renewal": "Renewal: {price} a year",
      "pick_button": "Pick {name}",
      "not_listed": "Want a name that is not listed? Write to support@sylentt.com, and say which business it is and the name you would like."
    },
    "picking": "Saving your pick.",
    "picked": {
      "title": "You picked {name}",
      "body": "{name} is not registered or reserved yet. We register it after your first successful payment, if it is still available then and still $20.00 or less for the first year and for renewal. To register it, we also need your business's details saved in the next section. You can pick a different name until we start registering this one.",
      "change_button": "Pick a different name"
    },
    "errors": {
      "not-offered": "That name is not on your list now, so it was not picked. Reload this page to see the names you can pick, or write to support@sylentt.com and say which business it is.",
      "registration-in-progress": "We have started registering the name you picked before, so it can no longer be changed here. If you have a question, write to support@sylentt.com and say which business it is.",
      "already-registered": "Your domain is already registered, so a different name cannot be picked here. If you have a question, write to support@sylentt.com and say which business it is.",
      "has-existing-domain": "Our records show a domain you already have for this site, so a new one cannot be set up here. To connect the one you have, go to sylentt.com/webdesign/domain/. If you want a new one instead, write to support@sylentt.com and say which business it is.",
      "signed-out": "You are signed out, so that did not go through. Ask for a sign-in link on the welcome page, then try again.",
      "failed": "That did not go through. Please try again, or write to support@sylentt.com and say which business it is."
    }
  }
} as const;
