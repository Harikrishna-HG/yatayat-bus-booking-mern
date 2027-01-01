import Article from './Article';

const Page = () => (
  <Article
    title="Welcome to Yatayat"
    intro="Yatayat makes going by bus in Nepal easier, from finding a seat to getting on."
    sections={[
      ['What you can do here', 'Look up trips between two places, compare buses, choose your seat and pay with your wallet. Your tickets stay in your account.'],
      ['Who runs the buses', 'Bus companies add their own buses and trips. The name of the company is shown with every trip, and its staff check your ticket when you board.'],
      ['What we care about', 'A seat is sold once. A price does not change after you book. And when something goes wrong on our side, you get your money back.'],
    ]}
  />
);

export default Page;
