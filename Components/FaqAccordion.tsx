import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  COD_GOVERNMENT_TAX_PKR,
  DEFAULT_DELIVERY_CONFIG,
  formatCurrency,
  RESELLER_SINDHORA_TAX_PKR,
  sanitizeDeliveryChargeConfig,
} from '../data/products';
import { Currency, DeliveryChargeConfig } from '../types/store';

type FaqTopic = 'All' | 'Studio Editions' | 'Shipping Policies' | 'Product Care';

interface FaqItem {
  id: string;
  topic: Exclude<FaqTopic, 'All'>;
  question: string;
  answer: string;
}

function buildFaqItems(deliveryConfig: DeliveryChargeConfig, currency: Currency): FaqItem[] {
  const cleanDelivery = sanitizeDeliveryChargeConfig(deliveryConfig);
  const feeText = formatCurrency(cleanDelivery.feePerOrderPkr, currency);
  const codTaxPkr = cleanDelivery.codTaxPkr ?? COD_GOVERNMENT_TAX_PKR;
  const resellerTaxPkr = cleanDelivery.resellerTaxPkr ?? RESELLER_SINDHORA_TAX_PKR;
  const codTaxNote =
    codTaxPkr > 0
      ? ` Cash on Delivery orders also include a ${formatCurrency(codTaxPkr, currency)} Government Tax.`
      : '';
  const resellerTaxNote =
    resellerTaxPkr > 0
      ? ` Reseller dropship orders carry a ${formatCurrency(resellerTaxPkr, currency)} Sindhora Tax per order.`
      : '';
  const customizedNote =
    ' Customized products require a minimum 30% Advance Payment (with the remaining 70% collected on delivery) or full Card/Advance payment.';
  const deliveryPolicyAnswer =
    cleanDelivery.feePerOrderPkr <= 0
      ? `All Sindhora orders qualify for complimentary insured delivery nationwide.${codTaxNote}${resellerTaxNote}${customizedNote} You can choose Cash on Delivery, Card Payment, or Advance Payment (100% full advance, 30% for customized items, or 25% deposit via Bank Transfer, JazzCash, or Easypaisa) for priority dispatch.`
      : cleanDelivery.chargeType === 'threshold'
      ? `Orders above ${formatCurrency(cleanDelivery.freeAbovePkr, currency)} qualify for complimentary insured delivery nationwide; orders below that threshold carry a ${feeText} per-order delivery fee.${codTaxNote}${resellerTaxNote}${customizedNote} You can choose Cash on Delivery, Card Payment, or Advance Payment (100% full advance, 30% for customized items, or 25% deposit via Bank Transfer, JazzCash, or Easypaisa) for priority dispatch.`
      : `Each order carries a flat ${feeText} delivery charge nationwide regardless of item count.${codTaxNote}${resellerTaxNote}${customizedNote} You can choose Cash on Delivery, Card Payment, or Advance Payment (100% full advance, 30% for customized items, or 25% deposit via Bank Transfer, JazzCash, or Easypaisa) for priority dispatch.`;

  return [
    {
      id: 'faq-editions-1',
      topic: 'Studio Editions',
      question: 'What makes Sindhora Studio Editions distinct from standard catalog items?',
      answer:
        'Studio Editions are produced in small, numbered runs across our fragrance, apparel, and home living workshops. Each piece uses elevated materials—such as FSC European white oak, hand-carved Spanish alabaster, and high-concentration Extrait perfume oils—and ships with an edition specification card.',
    },
    {
      id: 'faq-editions-2',
      topic: 'Studio Editions',
      question: 'Can I request custom monogramming or gift packaging on Studio Editions?',
      answer:
        'Yes. Select fragrance bottles and outerwear editions include a monogrammed gift-box finish option directly on the product detail view. Custom gift editions dispatch within 1–2 business days in our signature obsidian-and-gold presentation box.',
    },
    {
      id: 'faq-shipping-1',
      topic: 'Shipping Policies',
      question: 'How do delivery charges per order, dispatch times, and Advance Payment work?',
      answer: deliveryPolicyAnswer,
    },
    {
      id: 'faq-shipping-2',
      topic: 'Shipping Policies',
      question: 'What is your 30-day return and exchange policy?',
      answer:
        'Unused items in original, unopened packaging may be returned or exchanged within 30 days of delivery. Contact support@sindhora.com with your order number (e.g. SND-1041) to schedule a courier pickup; refunds or advance deposits are returned within 3–5 business days after inspection.',
    },
    {
      id: 'faq-care-1',
      topic: 'Product Care',
      question: 'How should I care for solid white oak furniture and natural alabaster lighting?',
      answer:
        'Wipe soap-finished oak frames gently with a barely damp lint-free cloth along the grain, avoiding harsh detergents or direct radiator heat. For carved alabaster shades, dust dry with a soft brush and use only the supplied low-heat 2700K LED bulb.',
    },
    {
      id: 'faq-care-2',
      topic: 'Product Care',
      question: 'How should Sindhora fragrances and audio electronics be stored for longevity?',
      answer:
        'Store perfumes upright away from direct sunlight and humidity to preserve saffron, oud, and citrus top notes. For wireless earbuds and ANC headphones, charge with a certified 5V USB-C adapter and keep charging contacts dry after workouts.',
    },
  ];
}

const TOPICS: FaqTopic[] = [
  'All',
  'Studio Editions',
  'Shipping Policies',
  'Product Care',
];

interface FaqAccordionProps {
  deliveryConfig?: DeliveryChargeConfig;
  currency?: Currency;
}

export function FaqAccordion({
  deliveryConfig = DEFAULT_DELIVERY_CONFIG,
  currency = 'PKR',
}: FaqAccordionProps) {
  const faqItems = buildFaqItems(deliveryConfig, currency);
  const [selectedTopic, setSelectedTopic] = useState<FaqTopic>('All');
  const [openId, setOpenId] = useState<string | null>(faqItems[0].id);

  const visibleItems =
    selectedTopic === 'All'
      ? faqItems
      : faqItems.filter((item) => item.topic === selectedTopic);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bg-[#0D0D0E] text-[#CFCAC0] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Minimalist Heading & Topic Filter */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#E5B54F] font-medium">
                Client Guide
              </p>
              <h2
                id="faq-heading"
                className="font-display text-2xl font-medium text-white mt-1.5"
              >
                Frequently Asked Questions
              </h2>
              <p className="text-xs text-[#9A968E] mt-2 leading-relaxed max-w-sm">
                Answers covering small-batch studio editions, advance payment and shipping terms,
                and long-term material care.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter FAQ topics"
              className="flex flex-wrap gap-1.5"
            >
              {TOPICS.map((topic) => {
                const active = selectedTopic === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedTopic(topic);
                      const firstMatch =
                        topic === 'All'
                          ? faqItems[0]
                          : faqItems.find((item) => item.topic === topic);
                      setOpenId(firstMatch ? firstMatch.id : null);
                    }}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#E5B54F] text-[#111111]'
                        : 'bg-[#17171A] text-[#CFCAC0] hover:text-white border border-white/10'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Hairline Accordion List */}
          <div className="lg:col-span-8 divide-y divide-white/10 border-y border-white/10">
            {visibleItems.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              return (
                <div key={item.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5B54F] rounded"
                  >
                    <div className="space-y-1 pr-4">
                      <span className="block text-[10px] uppercase tracking-[0.14em] text-[#9A968E]">
                        {item.topic}
                      </span>
                      <span className="block text-sm font-medium text-white group-hover:text-[#E5B54F] transition-colors">
                        {item.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#E5B54F] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      id={panelId}
                      className="pb-4 pr-8 text-xs text-[#A8A49B] leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
