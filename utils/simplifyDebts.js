/**
 * Simplifies roommate debts using the Greedy Min-Cash-Flow Algorithm.
 * Reduces N*(N-1)/2 pairwise debts into the minimum number of direct settlements.
 */
const simplifyDebts = (members = [], expenses = []) => {
  if (!Array.isArray(members) || members.length === 0) return [];
  if (!Array.isArray(expenses) || expenses.length === 0) return [];

  const netBalance = {};
  const memberMap = {};

  // Initialize each flatmate's net balance to 0
  members.forEach((member) => {
    const id = (member._id || member).toString();
    netBalance[id] = 0;
    memberMap[id] = {
      _id: member._id || member,
      id,
      name: member.name || "Roommate",
      email: member.email || "",
      upiId: member.upiId || "",
    };
  });

  // Compute net balance for each member (+ve = gets money back, -ve = owes money)
  expenses.forEach((expense) => {
    const payerId = expense.paidBy
      ? (expense.paidBy._id || expense.paidBy).toString()
      : null;

    if (payerId && netBalance[payerId] !== undefined) {
      netBalance[payerId] += Number(expense.amount) || 0;
    }

    const splits = expense.splitBetween || expense.splitAmong || [];
    splits.forEach((split) => {
      const userId = split.user
        ? (split.user._id || split.user).toString()
        : null;

      if (userId && netBalance[userId] !== undefined) {
        netBalance[userId] -= Number(split.share) || 0;
      }
    });
  });

  const debtors = [];
  const creditors = [];

  // Separate members into debtors (owe money) and creditors (get money back)
  Object.entries(netBalance).forEach(([userId, rawBalance]) => {
    const balance = Math.round(rawBalance * 100) / 100;
    if (balance < -0.01) {
      debtors.push({
        user: memberMap[userId],
        amount: Math.abs(balance),
      });
    } else if (balance > 0.01) {
      creditors.push({
        user: memberMap[userId],
        amount: balance,
      });
    }
  });

  // Sort descending to greedily match largest debtor with largest creditor
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settleAmount = Math.min(debtors[i].amount, creditors[j].amount);
    const roundedAmount = Math.round(settleAmount * 100) / 100;

    if (roundedAmount > 0) {
      const payer = debtors[i].user;
      const receiver = creditors[j].user;

      const upiLink = receiver.upiId
        ? `upi://pay?pa=${encodeURIComponent(receiver.upiId)}&pn=${encodeURIComponent(receiver.name)}&am=${roundedAmount}&cu=INR&tn=${encodeURIComponent("RoomSync Settlement")}`
        : "";

      settlements.push({
        from: payer,
        to: receiver,
        fromId: payer.id,
        fromName: payer.name,
        toId: receiver.id,
        toName: receiver.name,
        toUpiId: receiver.upiId || "",
        upiDeepLink: upiLink,
        amount: roundedAmount,
      });
    }

    debtors[i].amount -= settleAmount;
    creditors[j].amount -= settleAmount;

    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }

  return settlements;
};

module.exports = simplifyDebts;