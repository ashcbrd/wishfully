import { anonymousGiftLimit, accountGiftLimit } from "@/domain/free-wishlist";
type Section = { heading: string; paragraphs: string[]; steps?: string[] };
type Guide = {
  slug: string;
  topic: string;
  title: string;
  description: string;
  sections: Section[];
};

export const guides: Guide[] = [
  {
    slug: "christmas-wishlist",
    topic: "For Christmas",
    title: "How to make a Christmas wishlist to share with family",
    description:
      "When family, friends or godparents ask what you’d like, have a few ideas ready. Here’s how to make a Christmas wishlist you can share.",
    sections: [
      {
        heading: "Start with things you’d love to use",
        paragraphs: [
          "Think about things you’ll use, something you’ve had your eye on or a cash gift towards a bigger plan. You don’t need a long list. A few ideas give people somewhere to start.",
          "An estimated price can help people choose, but you can leave it blank. Add your size and favourite colour for clothes, or a model and store link if you have something specific in mind. Shopee, Lazada and TikTok Shop links can fill in details when available. You can keep, change or clear the suggested price before saving. Store prices may change.",
        ],
      },
      {
        heading: "Create your list",
        paragraphs: [
          `Add up to ${anonymousGiftLimit} items without an account, or ${accountGiftLimit} with a free account. Cash gifts count as one item.`,
        ],
        steps: [
          "Give your list a name, such as Mia’s Christmas wishes, add a message if you’d like, then choose “Create my wishlist draft”.",
          "Keep your private editing link somewhere safe. Anyone with it can change or delete your list, so keep it to yourself.",
          "Name a gift you’d like. Add an estimated price, photo, store link, size or colour if it helps. You can leave the price blank and let them choose a brand and price that works for them.",
          "For cash gifts, choose “A cash gift” and save it. Then add the wallet or bank details people need to send money, with a payment QR if you’d like.",
          "When your list is ready, choose “Publish wishlist”. You can then share its public link or QR code. Saved changes to a published wishlist appear immediately.",
        ],
      },
      {
        heading: "Keep the message simple",
        paragraphs: [
          "Try this message: “For anyone asking what I’d like this Christmas, here are a few ideas. No pressure, and thank you for thinking of me.”",
          "Send your public wishlist link in a message, or download its QR code for a post. Share it with family, friends and godparents who’ve asked for ideas.",
          "Making a list for a child? A first name or nickname is enough. Leave out school details and home addresses. Anyone with the public link can pass it on.",
        ],
      },
      {
        heading: "Check when your list expires",
        paragraphs: [
          "Your list expires 30 days after you create it, including the days you spend adding gifts. Changes won’t extend that time. Check the date and time in your editor, shown in Philippine time, especially if you’re planning ahead for Christmas.",
          "People buy items from the store or send cash through their own payment app. Wishfully doesn’t reserve gifts or track transfers. To avoid buying the same gift, family members can check with each other first.",
        ],
      },
    ],
  },
  {
    slug: "cash-gifts-and-payment-qr",
    topic: "Cash gifts",
    title: "How to add cash gifts to your wishlist",
    description:
      "Saving for something? Add a cash gift with your GCash, Maya, bank or other payment details. Here’s how it works for you and the people giving.",
    sections: [
      {
        heading: "Tell them what you’re saving for",
        paragraphs: [
          "A laptop, a trip or a Christmas treat. Give your cash gift a name and add it alongside your other wishes. You can include a savings goal, but it’s optional. It tells people about your plan, not how much they need to give.",
          "You’re sharing the details someone needs to send a gift through their own payment app. Your account isn’t connected to Wishfully. We don’t collect money, verify recipients, confirm transfers or track how much you’ve received.",
        ],
      },
      {
        heading: "Add a cash gift",
        paragraphs: [
          "Each cash gift can include up to three ways to send money. Use GCash, Maya, a bank or another service you already receive money through.",
        ],
        steps: [
          "In your wishlist editor, choose “A cash gift”. Add a name and a savings goal in pesos if you’d like, then save it.",
          "Enter the wallet or bank name and the recipient name shown in that service. Add an account or mobile number if you want people to use it.",
          "Confirm that anyone with your wishlist link can see these details, then choose “Add payment method”.",
          "To add a payment QR, upload the original code for receiving money from your wallet or bank. Keep the full code and its border, and check it before sharing.",
        ],
      },
      {
        heading: "How family and friends send a gift",
        paragraphs: [
          "They open your wishlist and select the wallet or bank name. From there, they can download your payment QR or copy the account details. They use a compatible payment app to scan or import the QR, or enter the account details. Options and fees depend on their payment service.",
          "Before sending, they should check the recipient name and amount in their payment app. Wishfully can’t confirm who owns a QR code. If anything looks wrong, they should ask you first. The payment app is where they check whether the transfer went through.",
        ],
      },
      {
        heading: "Know which QR code you’re sharing",
        paragraphs: [
          "Your wishlist QR opens the whole gift list. A payment QR comes from your wallet or bank and is used to send money. Choose “Download QR” when you want to share all your gift ideas in a post or on a card.",
          "Only share receiving details you have permission to publish. Never upload a login or approval QR, password, PIN, one-time password (OTP) or card security code. Anyone with your public link can save and forward the details. Deleting them from Wishfully won’t remove copies someone has already saved.",
        ],
      },
    ],
  },
  {
    slug: "share-wishlist-link-qr",
    topic: "Sharing your list",
    title: "How to share your wishlist by link or QR code",
    description:
      "Ready to send your list? Here’s which link to share, where a QR code helps and how to keep your editing link private.",
    sections: [
      {
        heading: "One link to share. One to keep.",
        paragraphs: [
          "Your public wishlist link is for family and friends. It shows your gifts, store links and any payment details you’ve added. People can browse, but they can’t change the list through that link.",
          "Your private editing link is for you. Anyone with it can edit or delete the list, so keep it somewhere only you can access.",
          "Start with a private draft. Add your gifts, photos and any receiving details, then choose “Publish wishlist”. Your sharing link and QR code appear after publishing. Use “Open public wishlist” to check the live page. Later saved changes appear there immediately.",
        ],
      },
      {
        heading: "Send a link in a message or Story",
        paragraphs: [
          "Choose “Copy link” to paste your link into a message. You can also use “Share” to open your device’s sharing options. If that option isn’t available, use the copy button.",
          "For a Story, add a clickable link if your social app supports one. A short note is enough: “My Christmas wishlist, for anyone asking.” A link is easy to open when someone is already looking at your post on their phone.",
        ],
      },
      {
        heading: "Add a QR code to a post or card",
        paragraphs: [
          "Choose “Download QR” to save your code as an image. Put it on a Story, invitation or printed card with a label like “Open my wishlist”.",
          "Keep the whole code and its border visible. Don’t stretch it or cover it with text. Test your finished image or printout before sharing, and include the public link too. It helps people who can’t easily scan a code on the screen they’re using.",
        ],
      },
      {
        heading: "Before you send it",
        paragraphs: [
          "Nobody needs an account to open your wishlist. Anyone with the public link can pass it on, so check that you’re happy to share everything on the page, including payment details.",
          "Keep your private editing link safe. You can also choose ‘Save to a free account’ to find this list in My wishlists after signing in on another device. The public link and QR stay the same. Signing in cannot recover an anonymous list you never saved to that account.",
          "Check your expiry date before sharing. Your list expires 30 days after you create it, and changes won’t extend that time. Both the public link and wishlist QR stop opening the list when it expires or you delete it.",
        ],
      },
    ],
  },
];
