import Article from './Article';

const Privacy = () => (
  <Article
    title="Privacy policy"
    intro="What we know about you, why, and who else sees it."
    sections={[
      ['What we keep', 'Your name, email address and mobile number, from when you sign up. Your password is stored in a form that nobody can read, including us.', 'For every booking: the passenger name and number, the trip, the seats and what was paid. Messages you send with the contact form.'],
      ['Who sees it', 'The bus company you travel with sees the passenger name, the mobile number and the seats of its own trips. It needs them to let you board.', 'eSewa or Khalti handles your payment on its own page. We send it the amount and a payment number, not your name or phone number. We never see your wallet login.'],
      ['Cookies', 'We use one cookie, which keeps you logged in. Your choice of light or dark colours is saved in your browser. There are no advertising or tracking cookies. The map on the contact page comes from Google, and is only loaded when you ask for it.'],
      ['Changing or deleting your data', 'You can change your name and number in your profile. To delete your account, send us a message. Records of payments may have to be kept for the time the law requires.'],
    ]}
  />
);

export default Privacy;
