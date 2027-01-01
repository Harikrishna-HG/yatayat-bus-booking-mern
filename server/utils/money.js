// Amounts are rupees in the database and whole paisa when they are compared or sent to a gateway.
const toPaisa = (rupees) => Math.round(Number(rupees) * 100);
const roundRupees = (rupees) => toPaisa(rupees) / 100;

module.exports = { toPaisa, roundRupees };
