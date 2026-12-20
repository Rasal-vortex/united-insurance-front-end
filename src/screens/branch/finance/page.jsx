import { useCallback, useEffect, useState } from "react";
import { accountService } from "@/services/account-service";
import { expenseService } from "@/services/expense-service";
import { closingService } from "@/services/closing-service";
import { customerService } from "@/services/customer-service";
import { policyService } from "@/services/policy-service";
import toast from "react-hot-toast";

const unwrap = (response) => response?.data ?? response;
const rows = (response) => {
  const data = unwrap(response);
  return Array.isArray(data)
    ? data
    : (data?.records ?? data?.items ?? data?.rows ?? []);
};
const money = (value) =>
  `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const inputClass =
  "mt-1 h-10 w-full rounded-lg border border-[#d8e5ec] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#075778]/30";

export const FinancePage = ({ onNavigate }) => {
  const [tab, setTab] = useState("accounts");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [closings, setClosings] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [ledger, setLedger] = useState(null);
  const [form, setForm] = useState({
    customerId: "",
    policyId: "",
    type: "PAYMENT",
    amount: "",
    description: "",
  });
  const [expense, setExpense] = useState({
    category: "",
    amount: "",
    description: "",
    expenseDate: new Date().toISOString().slice(0, 10),
  });
  const [editingExpenseId, setEditingExpenseId] = useState("");
  const [closing, setClosing] = useState({
    closingDate: new Date().toISOString().slice(0, 10),
    openingBalance: "",
    cashReceived: "0",
    bankReceived: "0",
    expensesPaid: "0",
    closingBalanceDeclared: "",
    notes: "",
  });
  const [editingClosingId, setEditingClosingId] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [customerResponse, policyResponse] = await Promise.all([
        customerService.getCustomers({ page: 1, limit: 100 }),
        policyService.getPolicies({ page: 1, limit: 100 }),
      ]);
      setCustomers(rows(customerResponse));
      setPolicies(rows(policyResponse));
      if (tab === "accounts")
        setTransactions(
          rows(await accountService.getTransactions({ page: 1, limit: 50 })),
        );
      if (tab === "expenses")
        setExpenses(
          rows(await expenseService.getExpenses({ page: 1, limit: 50 })),
        );
      if (tab === "closings")
        setClosings(
          rows(await closingService.getClosings({ page: 1, limit: 50 })),
        );
    } catch (err) {
      setError(err?.message || "Could not load finance records.");
    }
  }, [tab]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (customerId)
      accountService
        .getCustomerLedger(customerId)
        .then((r) => setLedger(unwrap(r)))
        .catch((e) => setError(e.message));
    else setLedger(null);
  }, [customerId]);

  const submit = async (event, action) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice("Saved successfully.");
      await load();
      if (customerId)
        setLedger(unwrap(await accountService.getCustomerLedger(customerId)));
    } catch (err) {
      const message =
        err?.statusCode === 409
          ? "Payment already recorded for this policy."
          : err?.message || "Could not save this record.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };
  const createTransaction = (event) =>
    submit(event, async () => {
      if (form.type === "PAYMENT" && !form.policyId)
        throw new Error("Select the policy this payment belongs to.");
      await accountService.createTransaction({
        customerId: form.customerId,
        ...(form.type === "PAYMENT" ? { policyId: form.policyId } : {}),
        type: form.type,
        amount: Number(form.amount),
        description: form.description || undefined,
      });
      setForm({
        customerId: "",
        policyId: "",
        type: "PAYMENT",
        amount: "",
        description: "",
      });
    });
  const createExpense = (event) =>
    submit(event, async () => {
      const payload = {
        category: expense.category,
        amount: Number(expense.amount),
        description: expense.description || undefined,
        expenseDate: new Date(expense.expenseDate).toISOString(),
      };
      if (editingExpenseId)
        await expenseService.updateExpense(editingExpenseId, payload);
      else await expenseService.createExpense(payload);
      setEditingExpenseId("");
      setExpense({
        category: "",
        amount: "",
        description: "",
        expenseDate: new Date().toISOString().slice(0, 10),
      });
    });
  const createClosing = (event) =>
    submit(event, async () => {
      const { closingDate, ...values } = closing;
      const payload = {
        ...values,
        openingBalance:
          values.openingBalance === ""
            ? undefined
            : Number(values.openingBalance),
        cashReceived: Number(values.cashReceived),
        bankReceived: Number(values.bankReceived),
        expensesPaid: Number(values.expensesPaid),
        closingBalanceDeclared:
          values.closingBalanceDeclared === ""
            ? undefined
            : Number(values.closingBalanceDeclared),
      };
      if (editingClosingId)
        await closingService.updateClosing(editingClosingId, payload);
      else
        await closingService.createClosing({
          ...payload,
          closingDate: new Date(closingDate).toISOString(),
        });
      setEditingClosingId("");
    });

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-1 py-1 lg:px-3 lg:py-3">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-[#183d50]">
            Branch finance
          </h1>
          <p className="mt-1 text-sm text-[#5c7481]">
            Customer accounts, operating expenses, and daily cash closings.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="rounded-lg border border-[#d8e5ec] bg-white px-4 py-2 text-sm font-semibold"
        >
          Refresh
        </button>
      </header>
      <nav
        aria-label="Finance sections"
        className="flex flex-wrap gap-2 border-b border-[#d8e5ec] pb-2"
      >
        {[
          ["accounts", "Accounts"],
          ["expenses", "Expenses"],
          ["closings", "Daily closings"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === key ? "bg-[#e4f1f7] text-[#064968]" : "text-[#526b78] hover:bg-[#e4edf2]"}`}
            aria-current={tab === key ? "page" : undefined}
          >
            {label}
          </button>
        ))}
      </nav>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#f2b8b5] bg-[#fff4f2] p-3 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-[#b8dfc2] bg-[#f0faf2] p-3 text-sm text-[#245b32]"
        >
          {notice}
        </div>
      )}

      {tab === "accounts" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
          <section className="rounded-xl border border-[#e4edf2] bg-white p-5">
            <h2 className="text-lg font-bold">Record an account entry</h2>
            <p className="mt-1 text-sm text-[#5c7481]">
              A policy can have one payment entry.
            </p>
            <form onSubmit={createTransaction} className="mt-4 grid gap-3">
              <label className="text-sm font-semibold">
                Customer
                <select
                  className={inputClass}
                  value={form.customerId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      customerId: e.target.value,
                      policyId: "",
                    })
                  }
                  required
                >
                  <option value="">Choose customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.phone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Entry type
                <select
                  className={inputClass}
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="PAYMENT">Payment</option>
                  <option value="CHARGE">Charge</option>
                  <option value="CREDIT">Credit</option>
                </select>
              </label>
              {form.type === "PAYMENT" && (
                <label className="text-sm font-semibold">
                  Policy
                  <select
                    className={inputClass}
                    value={form.policyId}
                    onChange={(e) =>
                      setForm({ ...form, policyId: e.target.value })
                    }
                    required
                  >
                    <option value="">Choose policy</option>
                    {policies
                      .filter(
                        (p) =>
                          !form.customerId || p.customerId === form.customerId,
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.policyNumber} —{" "}
                          {p.customer?.name ||
                            customers.find((c) => c.id === p.customerId)
                              ?.name ||
                            "Policy"}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label className="text-sm font-semibold">
                Amount
                <input
                  className={inputClass}
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold">
                Description
                <input
                  className={inputClass}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
              <button
                disabled={busy}
                className="mt-1 rounded-lg bg-[#075778] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : "Record entry"}
              </button>
            </form>
          </section>
          <div className="grid content-start gap-4">
            <section className="rounded-xl border border-[#e4edf2] bg-white p-5">
              <h2 className="text-lg font-bold">Customer balance</h2>
              <label className="mt-3 block max-w-md text-sm font-semibold">
                Select customer
                <select
                  className={inputClass}
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                >
                  <option value="">Choose customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {ledger && (
                <>
                  <div className="mt-4 grid gap-2 sm:grid-cols-4">
                    {[
                      ["Charges", ledger.totals?.charges],
                      ["Payments", ledger.totals?.payments],
                      ["Credits", ledger.totals?.credits],
                    ].map(([key, value]) => (
                      <div className="rounded-lg bg-[#f4f8fb] p-3" key={key}>
                        <div className="text-xs text-[#5c7481]">{key}</div>
                        <div className="mt-1 text-lg font-bold">
                          {money(value)}
                        </div>
                      </div>
                    ))}
                    <div className="rounded-lg bg-[#e4f1f7] p-3">
                      <div className="text-xs text-[#064968]">Balance</div>
                      <div className="mt-1 text-lg font-bold">
                        {money(ledger.balance)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <h3 className="text-sm font-bold">Customer ledger</h3>
                    <ul className="mt-2 divide-y divide-[#e4edf2]">
                      {(ledger.entries || []).slice(0, 6).map((entry) => (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between gap-3 py-2 text-xs"
                        >
                          <span>
                            {entry.type} ·{" "}
                            {entry.description ||
                              new Date(entry.occurredAt).toLocaleDateString()}
                          </span>
                          <span className="font-semibold">
                            {money(entry.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {!ledger.entries?.length && (
                      <p className="mt-2 text-xs text-[#5c7481]">
                        No ledger entries for this customer.
                      </p>
                    )}
                  </div>
                </>
              )}
            </section>
            <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
              <div className="border-b p-4">
                <h2 className="font-bold">Recent account entries</h2>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f4f8fb] text-xs">
                    <tr>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Policy</th>
                      <th className="p-3">Type</th>
                      <th className="p-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t) => (
                      <tr className="border-t" key={t.id}>
                        <td className="px-3 py-1">
                          {t.customer?.name ||
                            customers.find((c) => c.id === t.customerId)
                              ?.name ||
                            "—"}
                        </td>
                        <td className="px-3 py-1">
                          {policies.find((p) => p.id === t.policyId)
                            ?.policyNumber || "—"}
                        </td>
                        <td className="px-3 py-1">{t.type}</td>
                        <td className="px-3 py-1 text-right">{money(t.amount)}</td>
                      </tr>
                    ))}
                    {!transactions.length && (
                      <tr>
                        <td
                          colSpan="4"
                          className="p-8 text-center text-[#5c7481]"
                        >
                          No account entries returned.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === "expenses" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(300px,0.7fr)_minmax(0,1.3fr)]">
          <section className="rounded-xl border border-[#e4edf2] bg-white p-5">
            <h2 className="text-lg font-bold">
              {editingExpenseId ? "Edit expense" : "Add expense"}
            </h2>
            <form onSubmit={createExpense} className="mt-4 grid gap-3">
              <label className="text-sm font-semibold">
                Category
                <input
                  className={inputClass}
                  required
                  value={expense.category}
                  onChange={(e) =>
                    setExpense({ ...expense, category: e.target.value })
                  }
                />
              </label>
              <label className="text-sm font-semibold">
                Amount
                <input
                  className={inputClass}
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={expense.amount}
                  onChange={(e) =>
                    setExpense({ ...expense, amount: e.target.value })
                  }
                />
              </label>
              <label className="text-sm font-semibold">
                Date
                <input
                  className={inputClass}
                  type="date"
                  required
                  value={expense.expenseDate}
                  onChange={(e) =>
                    setExpense({ ...expense, expenseDate: e.target.value })
                  }
                />
              </label>
              <label className="text-sm font-semibold">
                Description
                <input
                  className={inputClass}
                  value={expense.description}
                  onChange={(e) =>
                    setExpense({ ...expense, description: e.target.value })
                  }
                />
              </label>
              <div className="flex gap-2">
                {editingExpenseId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExpenseId("");
                      setExpense({
                        category: "",
                        amount: "",
                        description: "",
                        expenseDate: new Date().toISOString().slice(0, 10),
                      });
                    }}
                    className="rounded-lg border px-4 py-2.5 text-sm"
                  >
                    Cancel
                  </button>
                )}
                <button
                  disabled={busy}
                  className="rounded-lg bg-[#075778] px-4 py-2.5 text-sm font-bold text-white"
                >
                  {busy
                    ? "Saving…"
                    : editingExpenseId
                      ? "Save changes"
                      : "Save expense"}
                </button>
              </div>
            </form>
          </section>
          <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
            <div className="border-b p-4">
              <h2 className="font-bold">Operating expenses</h2>
            </div>
            <div className="overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f4f8fb] text-xs">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr className="border-t" key={e.id}>
                      <td className="px-3 py-1">
                        {e.expenseDate
                          ? new Date(e.expenseDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-3 py-1">{e.category}</td>
                      <td className="px-3 py-1">{e.description || "—"}</td>
                      <td className="px-3 py-1 text-right">{money(e.amount)}</td>
                      <td className="px-3 py-1 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingExpenseId(e.id);
                              setExpense({
                                category: e.category || "",
                                amount: String(e.amount ?? ""),
                                description: e.description || "",
                                expenseDate: e.expenseDate
                                  ? String(e.expenseDate).slice(0, 10)
                                  : new Date().toISOString().slice(0, 10),
                              });
                            }}
                            className="text-[#064968]"
                          >
                            Edit
                          </button>
                          <button
                            className="text-[#93000a]"
                            onClick={async () => {
                              if (window.confirm("Delete this expense?")) {
                                try {
                                  await expenseService.deleteExpense(e.id);
                                  await load();
                                } catch (err) {
                                  setError(err.message);
                                }
                              }
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!expenses.length && (
                    <tr>
                      <td
                        colSpan="5"
                        className="p-8 text-center text-[#5c7481]"
                      >
                        No expenses returned.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === "closings" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(300px,0.7fr)_minmax(0,1.3fr)]">
          <section className="rounded-xl border border-[#e4edf2] bg-white p-5">
            <h2 className="text-lg font-bold">
              {editingClosingId
                ? "Edit daily closing draft"
                : "Create daily closing"}
            </h2>
            <p className="mt-1 text-sm text-[#5c7481]">
              One closing is allowed per branch and date. Submitted closings are
              locked.
            </p>
            <form
              onSubmit={createClosing}
              className="mt-4 grid gap-3 sm:grid-cols-2"
            >
              {[
                ["closingDate", "Closing date", "date"],
                ["openingBalance", "Opening balance", "number"],
                ["cashReceived", "Cash received", "number"],
                ["bankReceived", "Bank received", "number"],
                ["expensesPaid", "Expenses paid", "number"],
                [
                  "closingBalanceDeclared",
                  "Declared closing balance",
                  "number",
                ],
              ].map(([key, label, type]) => (
                <label className="text-sm font-semibold" key={key}>
                  {label}
                  <input
                    className={inputClass}
                    type={type}
                    min={type === "number" ? "0" : undefined}
                    step={type === "number" ? "0.01" : undefined}
                    readOnly={editingClosingId && key === "closingDate"}
                    required={
                      key === "closingDate" ||
                      ["cashReceived", "bankReceived", "expensesPaid"].includes(
                        key,
                      )
                    }
                    value={closing[key]}
                    onChange={(e) =>
                      setClosing({ ...closing, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
              <label className="text-sm font-semibold sm:col-span-2">
                Notes
                <textarea
                  className="mt-1 w-full rounded-lg border border-[#d8e5ec] p-3 text-sm"
                  rows="2"
                  value={closing.notes}
                  onChange={(e) =>
                    setClosing({ ...closing, notes: e.target.value })
                  }
                />
              </label>
              <div className="flex gap-2 sm:col-span-2">
                {editingClosingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingClosingId("");
                      setClosing({
                        closingDate: new Date().toISOString().slice(0, 10),
                        openingBalance: "",
                        cashReceived: "0",
                        bankReceived: "0",
                        expensesPaid: "0",
                        closingBalanceDeclared: "",
                        notes: "",
                      });
                    }}
                    className="rounded-lg border px-4 py-2.5 text-sm"
                  >
                    Cancel
                  </button>
                )}
                <button
                  disabled={busy}
                  className="rounded-lg bg-[#075778] px-4 py-2.5 text-sm font-bold text-white"
                >
                  {busy
                    ? "Saving…"
                    : editingClosingId
                      ? "Save draft changes"
                      : "Save draft"}
                </button>
              </div>
            </form>
          </section>
          <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
            <div className="border-b p-4">
              <h2 className="font-bold">Daily closings</h2>
            </div>
            <div className="overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f4f8fb] text-xs">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Closing balance</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {closings.map((c) => (
                    <tr className="border-t" key={c.id}>
                      <td className="px-3 py-1">
                        {c.closingDate
                          ? new Date(c.closingDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-3 py-1">{c.status}</td>
                      <td className="px-3 py-1 text-right">
                        {money(c.closingBalanceDeclared ?? c.closingBalance)}
                      </td>
                      <td className="px-3 py-1 text-right">
                        {c.status === "DRAFT" && (
                          <div className="flex justify-end gap-2">
                            <button
                              className="text-[#064968]"
                              onClick={() => {
                                setEditingClosingId(c.id);
                                setClosing({
                                  closingDate: c.closingDate
                                    ? String(c.closingDate).slice(0, 10)
                                    : "",
                                  openingBalance: c.openingBalance ?? "",
                                  cashReceived: c.cashReceived ?? "0",
                                  bankReceived: c.bankReceived ?? "0",
                                  expensesPaid: c.expensesPaid ?? "0",
                                  closingBalanceDeclared:
                                    c.closingBalanceDeclared ?? "",
                                  notes: c.notes || "",
                                });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              className="rounded bg-[#e4f1f7] px-3 py-1 text-xs font-bold text-[#064968]"
                              onClick={async () => {
                                if (
                                  window.confirm(
                                    "Submit and lock this closing?",
                                  )
                                ) {
                                  try {
                                    await closingService.submitClosing(c.id);
                                    await load();
                                  } catch (err) {
                                    setError(err.message);
                                  }
                                }
                              }}
                            >
                              Submit
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!closings.length && (
                    <tr>
                      <td
                        colSpan="4"
                        className="p-8 text-center text-[#5c7481]"
                      >
                        No closings returned.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
