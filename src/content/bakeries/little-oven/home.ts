import type { HomeContent } from "../types";

/**
 * Editable homepage copy. These are general descriptions of how ordering works
 * on this website — they make no claims about the bakery's history, address or
 * customers. The bakery story and testimonials are set in this bakery's
 * `settings` (index.ts).
 */

const hero = {
  eyebrow: "Home bakery",
  headline: "Handcrafted treats, made with love.",
  body: "Freshly prepared cakes, pastries, cookies and baked treats — made to order in small batches. Choose your favourites and send your order straight to the bakery on WhatsApp.",
  primaryCta: "Explore the Menu",
  secondaryCta: "Order on WhatsApp",
};

const orderingSteps = [
  {
    title: "Choose your treats",
    body: "Browse the menu, pick a size and add-ons, and add a message for the cake if you like.",
  },
  {
    title: "Add your details",
    body: "Tell us whether you'd like pickup or delivery, your preferred date and time slot, and any notes.",
  },
  {
    title: "Send on WhatsApp",
    body: "We prepare a neat order message for you. Open WhatsApp and press Send to share it with the bakery.",
  },
  {
    title: "Get confirmation",
    body: "The bakery replies to confirm availability, the final total and payment details. Your order is booked only after this confirmation.",
  },
];

const customCakeBanner = {
  eyebrow: "Made just for you",
  heading: "Dreaming of a one-of-a-kind cake?",
  body: "Share the occasion, theme and size you have in mind. The bakery will reply on WhatsApp to discuss the design and confirm a quote.",
  cta: "Start a custom cake inquiry",
};

const faqs = [
  {
    question: "How do I place an order?",
    answer:
      "Add items to your basket, fill in your details at checkout and tap “Open WhatsApp”. Your order details appear in a message to the bakery — press Send in WhatsApp to share it.",
  },
  {
    question: "Is my order confirmed once I send the WhatsApp message?",
    answer:
      "Not yet. Sending the message starts an order inquiry. The bakery will reply to confirm availability, the final price and how to pay. Your order is confirmed only when the bakery says so.",
  },
  {
    question: "Do I pay on this website?",
    answer: "No. This website does not take payments. The bakery shares payment options with you on WhatsApp after confirming your order.",
  },
  {
    question: "How much notice do you need?",
    answer:
      "Most items need at least the minimum notice shown at checkout; some cakes need longer, which is mentioned on the product page. For custom designs, please get in touch as early as you can.",
  },
  {
    question: "Can I add a message to my cake?",
    answer: "Yes — products that support it have a “Message on the cake” field. You can also add special instructions at checkout.",
  },
  {
    question: "Do you cater for allergies or dietary needs?",
    answer:
      "Allergen and dietary information is shown on a product page only when the bakery has provided it. Home kitchens may handle common allergens, so please mention any allergies in your order notes and confirm with the bakery before ordering.",
  },
];

export const home: HomeContent = { hero, orderingSteps, customCakeBanner, faqs };
