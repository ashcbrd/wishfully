type Section = { heading: string; paragraphs: string[]; steps?: string[] };
type Guide = {
  slug: string;
  title: string;
  description: string;
  sections: Section[];
};

export const guides: Guide[] = [
  {
    slug: "christmas-wishlist",
    title: "How to make a Christmas wishlist to share with family",
    description:
      "Give family, friends and godparents a few gift ideas when they ask. Make a Christmas wishlist with optional cash-gift details.",
    sections: [
      {
        heading: "Start with the things you would actually use",
        paragraphs: [
          "A wishlist gives people a few ideas when they ask what you would like. You can include everyday items, something you have been saving for or a Christmas cash gift. You do not need to fill every space. A short list of useful gifts can be easier to choose from.",
          "Choose a mix of prices so people can decide what works for them. For clothing, add the size and colour. For a gadget, include the model and a store link. Enter the current price as a guide, and remember that a store may change it later. Wishfully does not import product details or check prices for you.",
        ],
      },
      {
        heading: "Create your list",
        paragraphs: [
          "You can create a Wishfully list without an account. Each list holds up to 30 gifts, including cash gifts.",
        ],
        steps: [
          "Choose Create my free wishlist. Give it a name, such as Mia’s Christmas wishes, and add an optional message.",
          "Save the private editing link. It lets you change or delete the list later. Keep it separate from the link you share with family.",
          "Add an item with its name and price. Add a photo, store link and preferences if they help someone choose.",
          "For Christmas cash gifts, choose A cash gift. Save it, then add your wallet or bank’s receiving details and an optional payment QR.",
        ],
      },
      {
        heading: "Share it without making a gift feel expected",
        paragraphs: [
          "Try this message: “For anyone asking what I’d like this Christmas, here are a few ideas. No pressure, and thank you for thinking of me.”",
          "Send your public link directly to family, friends and godparents, or download the wishlist QR for a post.",
          "If you make a list for a child, use a first name or nickname. Leave out school details, home addresses and other information that does not help someone choose a gift. Anyone with the public link can forward it.",
        ],
      },
      {
        heading: "Check the date before sharing",
        paragraphs: [
          "A wishlist expires 30 days after creation, including time spent setting it up. Editing does not extend that period. Check the expiry date and Philippine time in your editor before sending the link, especially if you are preparing well ahead of Christmas.",
          "People buy gifts at the store or send cash through their own payment app. Wishfully does not reserve items or track transfers. If avoiding duplicates matters, family members can coordinate with each other before buying.",
        ],
      },
    ],
  },
  {
    slug: "cash-gifts-and-payment-qr",
    title: "How cash gifts and payment QR codes work on Wishfully",
    description:
      "Add receiving details from GCash, Maya, a bank or another service, and understand what your family and friends will see.",
    sections: [
      {
        heading: "A way to share your receiving details",
        paragraphs: [
          "A cash gift can be something specific, such as a laptop fund, or a Christmas cash gift. It sits beside the other gifts on your wishlist. Adding a wallet or bank name does not connect that account to Wishfully. You are sharing the receiving details that someone can use in their own payment app.",
          "Wishfully does not collect money, verify the recipient, confirm transfers or show a total raised. An optional savings goal explains what you are saving for. It is not a required contribution or a progress tracker.",
        ],
      },
      {
        heading: "Add a cash gift",
        paragraphs: [
          "Each cash gift can have up to three receiving methods. Use the services you already receive money through; the feature is not limited to GCash.",
        ],
        steps: [
          "In your wishlist editor, choose A cash gift. Add a name and an optional savings goal in pesos, then save it.",
          "Enter the wallet or bank name and the recipient name shown in that service. You can also enter an account or mobile number.",
          "Confirm that the details may be seen by anyone with your wishlist link, then save the receiving method.",
          "If you want to include a payment QR, upload the original receiving QR from that service. Keep the full code and its border, and check it before sharing.",
        ],
      },
      {
        heading: "What someone giving a gift does",
        paragraphs: [
          "The person opens your wishlist and expands the wallet or bank name. They can download the payment QR or copy the account details. They then use a compatible payment app to scan or import the QR, or enter the account details. Availability and fees depend on the service they use.",
          "The name and amount shown in the payment app should be checked before sending. Wishfully cannot confirm that a QR belongs to the person named on the wishlist. If something is unclear, ask the wishlist owner directly. After sending, the payment app is where the sender checks the transfer result.",
        ],
      },
      {
        heading: "Keep payment QRs separate from wishlist QRs",
        paragraphs: [
          "The wishlist QR opens your gift list in a browser. A payment QR is supplied by your wallet or bank for receiving money. Download wishlist QR is the code to post when you want people to browse all your wishes.",
          "Only share receiving details you have permission to publish. Do not upload a login or approval QR, password, PIN, OTP or card security code. People with your public link can save and forward the details. Removing them from Wishfully cannot remove copies someone already downloaded.",
        ],
      },
    ],
  },
  {
    slug: "share-wishlist-link-qr",
    title: "How to share your wishlist by link or QR code",
    description:
      "Choose the right link for messages and Stories, keep your editing link private and check what people can see before sharing.",
    sections: [
      {
        heading: "Start with the public wishlist link",
        paragraphs: [
          "Your wishlist has a public link for other people and a private editing link for you. The public link opens the gifts, store links and payment details you have added. It does not let someone change the list. The private link lets its holder edit or delete it, so keep that one to yourself.",
          "In the editor’s Share your wishlist section, choose Open public wishlist to review the page. Check gift names, prices and receiving details before copying the public link. Every saved change appears on that page immediately; there is no separate publish button.",
        ],
      },
      {
        heading: "Send a link in a message or Story",
        paragraphs: [
          "Copy wishlist link gives you the public address to paste into a message. Share wishlist uses your device’s sharing options where available. If sharing is unavailable, the copy button still gives you the link.",
          "For a Story, use a clickable link where your social app supports one. Add a short note that explains what the page is, such as “My Christmas wishlist, for anyone asking.” A direct link is useful when people are already viewing your post on the phone they would use to open the list.",
        ],
      },
      {
        heading: "Use a wishlist QR for an image or printout",
        paragraphs: [
          "Choose Download wishlist QR to save an image that opens your list. You can place it on an invitation, a printed card or a Story image. Add a label such as “Open my wishlist” so people know what scanning it will do.",
          "Keep the whole QR, including its border, visible. Avoid stretching it or covering it with text. Test the final image or printout before sharing. Include the public link as another way to open the list, especially when someone may find it difficult to scan a code on the same screen.",
        ],
      },
      {
        heading: "Know what stays private",
        paragraphs: [
          "People do not need an account to view your wishlist. Anyone who receives the public link can pass it on, so include only information you are comfortable sharing. Your payment QR is different from your wishlist QR and can contain receiving details.",
          "Save your private editing link somewhere only you can access. This browser also remembers your most recently created wishlist, but clearing browser data removes that shortcut. Email and sign-in cannot recover a lost editing link.",
          "Your link stops working when the wishlist expires, 30 days after creation, or when you delete it. Editing does not restart the clock. Check the expiry date in the editor before reusing a link or QR for another occasion.",
        ],
      },
    ],
  },
];
