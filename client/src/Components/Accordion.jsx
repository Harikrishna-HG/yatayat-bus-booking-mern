import { useState } from 'react';
import { useApi } from '../useApi';
import { plural } from '../format';
import Icon from './Icon';

// The rules come from the platform settings, so these answers cannot go out of date.
const buildAnswers = (rules) => [
  ['How do I choose my seat?', 'Search for a trip and open it. The seat map shows which seats are free. Tap a seat to choose it, tap again to let it go.'],
  [
    'How long is my seat kept while I pay?',
    `Your seats are held for ${rules ? plural(rules.holdMinutes, 'minute') : 'a few minutes'}. When you start paying you get more time. If you do not finish, the seats go back on sale.`,
  ],
  ['How can I pay?', 'With eSewa or Khalti. The checkout page shows the methods that work right now. You can also pay cash at a counter of the bus company.'],
  [
    'I paid, but I do not see a ticket.',
    'Open My bookings. We keep asking the wallet about your payment, so the ticket appears there as soon as it is confirmed. If your seats were gone by then, a refund is opened instead.',
  ],
  [
    'Can I cancel, and what do I get back?',
    rules
      ? `Yes, until the bus leaves. Up to ${plural(rules.fullRefundHours, 'hour')} before departure you get everything back. Up to ${plural(rules.partialRefundHours, 'hour')} before, you get ${rules.partialRefundPercent}%. After that there is no refund. If the bus company cancels the trip, you always get everything back.`
      : 'Yes, until the bus leaves. The amount you get back is shown before you confirm.',
  ],
  ['How long does a refund take?', 'Refunds are sent by hand to the wallet you paid with. The status is shown on your booking.'],
  ['Do I have to print the ticket?', 'No. The code on your phone is enough. You can also download the ticket as a PDF or print it.'],
];

const Accordion = ({ isPage = false }) => {
  const { data: rules } = useApi('/api/settings', { cached: true });
  const [openIndex, setOpenIndex] = useState(0);
  const Heading = isPage ? 'h1' : 'h2';
  const Question = isPage ? 'h2' : 'h3';
  return (
    <section aria-labelledby="faq" className="wrap grid grid-cols-1 gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_2fr]">
      <Heading id="faq" className="text-2xl sm:text-3xl">Questions people ask</Heading>
      <div className="card divide-y divide-line">
        {buildAnswers(rules).map(([question, answer], index) => {
          const isOpen = openIndex === index;
          return (
            <div key={question}>
              <Question>
                <button
                  type="button" aria-expanded={isOpen} aria-controls={`answer-${index}`}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-3 text-left font-semibold"
                >
                  {question}
                  <Icon name="chevron-down" className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              </Question>
              <div id={`answer-${index}`} className="expander" data-open={isOpen}>
                <div><p className="px-5 pb-5 leading-relaxed text-muted">{answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Accordion;
