// The printed invoice / quotation (+ assurance page and credit note). Also used for the unsaved preview.
import { lines2list, SignBox } from './DocHeader.jsx';
import { M, W, dmy, addDays, MODE_NAME } from '../utils/format.js';

export const COPIES = ['Original for recipient', 'Duplicate', 'Office copy'];
const R = ({ k, v, cls = '' }) => (
  <tr className={cls}>
    <td>{k}</td>
    <td className="n">{v}</td>
  </tr>
);
const payName = p =>
  (p.mode === 'advance' ? `Advance${p.number ? ' ' + p.number : ''}` : p.mode === 'khata' ? `Khate se${p.number ? ' ' + p.number : ''}` : MODE_NAME[p.mode]) +
  (p.fixed_mg ? ` (${W(p.fixed_mg)} g fix ${p.purity})` : '');
const Gst = ({ x, pct }) =>
  x.igst ? (
    <R k={`IGST ${pct}%`} v={M(x.igst)} />
  ) : (
    <>
      <R k={`CGST ${pct / 2}%`} v={M(x.cgst)} />
      <R k={`SGST ${pct / 2}%`} v={M(x.sgst)} />
    </>
  );

// "Label : value" rows, as on the shop's reference bill.
const KV = ({ rows }) => (
  <table className="kv">
    <tbody>
      {rows
        .filter(([k, v]) => k && v)
        .map(([k, v]) => (
          <tr key={k}>
            <th>{k}</th>
            <td>: {v}</td>
          </tr>
        ))}
    </tbody>
  </table>
);

// Letterhead for invoice / quotation / credit note: shop details + logo, then customer (left) and bill no / date (right),
// then the title over the table.
function InvHeader({ s, title, copy = '', left = [], pairs = [] }) {
  const sh = s.shop;
  return (
    <header className="nv-head">
      <div className="nv-top">
        <div>
          <h1>{sh.name}</h1>
          {sh.tagline && <div className="nv-tag">{sh.tagline}</div>}
          <KV
            rows={[
              ['State', sh.state_name],
              ['State Code', sh.state_code],
              ['GSTIN', sh.gstin],
              ['PAN', sh.pan],
              ['Address', sh.address],
              ['Phone', sh.phone],
              ['Email', sh.email],
            ]}
          />
        </div>
        <img src={sh.logo || '/logo.svg'} alt="" />
      </div>
      <div className="nv-tx">
        <div>
          <div className="nv-sec">
            Customer Transactions
            {copy && <span>{copy}</span>}
          </div>
          <KV rows={left} />
        </div>
        <KV rows={pairs} />
      </div>
      <h2 className="nv-title">{title}</h2>
    </header>
  );
}

export default function InvoiceDoc({ b, payments = [], open = 0, qr, words, s, cns = [], copy }) {
  const c = b.data.calc,
    isInv = b.kind === 'invoice',
    L = c.lines;
  const sum = k => L.reduce((x, l) => x + Number(l[k] || 0), 0);
  const value = l => l.metal + (l.wastage || 0); // bills made before wastage was removed still add up
  const extra = l => l.stone + l.hallmark;
  const hasExtra = L.some(extra),
    hasDisc = L.some(l => l.discount);
  const grossValue = L.reduce((x, l) => x + value(l) + l.making + extra(l), 0);
  const gstPct = (Number(s.gst.rate_bp) || 300) / 100;
  const rates = [...new Map(L.map(l => [l.metal_type + l.purity, `${l.purity} ₹${M(l.rate)}/g`])).values()].join(', ');
  const validTill = !isInv && b.valid_days ? dmy(addDays(b.date, b.valid_days)) : '';
  // Column order like the shop's reference bill: Sl, HSN, item/purity, weights, metal value, VA (making) %, gross amount.
  const hasLess = L.some(l => l.less_mg > 0);
  const vaPct = l => (l.making_type === 'pct' ? Number(l.making_in) : l.metal ? Math.round((l.making * 10000) / value(l)) / 100 : 0);
  const cols = [
    'Sl No.',
    'HSN Code',
    'Item Description / Purity',
    'Gross Wt (g)',
    ...(hasLess ? ['Stone/Other Wt (g)'] : []),
    'Net Wt (g)',
    'Metal Value',
    'VA %',
    'VA Amount',
    ...(hasExtra ? ['Stone + HM'] : []),
    ...(hasDisc ? ['Discount'] : []),
    'Gross Amount',
  ];
  const terms = lines2list(s.bill.terms),
    assurance = lines2list(s.bill.assurance);
  const txns = [
    [isInv ? 'Invoice Total' : 'Total', M(b.total)],
    ...(b.old_value > 0 ? [['Less: Purana gold/chandi', '-' + M(b.old_value)]] : []),
    ['Net Receivable', M(b.payable)],
    ...(isInv && open ? [['Balance (udhaar)', M(open)]] : []),
  ];
  const modes = isInv ? payments.map(p => [payName(p) + (p.date !== b.date ? ' · ' + dmy(p.date) : ''), M(p.amount)]) : [];
  const settle = Array.from({ length: Math.max(txns.length, modes.length) }, (_, i) => [...(txns[i] || ['', '']), ...(modes[i] || ['', ''])]);
  const oldSum = k => c.oldLines.reduce((x, o) => x + o[k], 0);
  const stamp =
    b.status === 'cancelled' ? (
      <div className="stamp">CANCELLED</div>
    ) : b.status === 'converted' ? (
      <div className="stamp soft">INVOICE BAN CHUKA</div>
    ) : b.status === 'returned' ? (
      <div className="stamp soft">WAPSI · {cns.at(-1)?.number || ''}</div>
    ) : b.returned_lines?.length ? (
      <div className="stamp soft">KUCH SAAMAAN WAPAS</div>
    ) : null;
  // Print: up to 12 rows (items + old gold) fit one A4 page. A longer bill becomes two proper pages, each with the
  // shop header: page 1 = customer and as many items as fit (a long name that wraps counts as two rows),
  // page 2 = the other items, totals and terms.
  const rowsOf = l => (`${l.desc || 'Gold jewellery'} ${l.purity}`.length + (l.huid ? 8 + l.huid.length : 0) + (l.less_mg > 0 ? 20 : 0) > 34 ? 2 : 1);
  const split = L.reduce((n, l) => n + rowsOf(l), 0) + c.oldLines.length > 12;
  let cut = L.length;
  if (split) {
    cut = 0;
    for (let used = 0; cut < L.length && used + rowsOf(L[cut]) <= 34; cut++) used += rowsOf(L[cut]);
  }
  // more than 8 rows: tighter rows and text
  const dense = L.length + c.oldLines.length > 8 ? ' dense' : '';
  const row = (l, i) => (
    <tr key={i}>
      <td>{i + 1}</td>
      <td>{l.hsn}</td>
      <td className="item">
        <b>
          {(l.desc || (l.metal_type === 'gold' ? 'Gold jewellery' : 'Silver article')).toUpperCase()} ({l.purity})
        </b>
        {l.pcs > 1 && ` · ${l.pcs} pcs`}
        <div className="sub">{[l.huid && 'HUID ' + l.huid, `@ ₹${M(l.rate)}/g`].filter(Boolean).join(' · ')}</div>
      </td>
      <td className="n">{W(l.gross_mg)}</td>
      {hasLess && <td className="n">{l.less_mg > 0 ? W(l.less_mg) : '—'}</td>}
      <td className="n">{W(l.net_mg)}</td>
      <td className="n">{M(value(l))}</td>
      <td className="n">{vaPct(l).toFixed(2)}</td>
      <td className="n">{M(l.making)}</td>
      {hasExtra && <td className="n">{extra(l) ? M(extra(l)) : '—'}</td>}
      {hasDisc && <td className="n">{l.discount ? M(l.discount) : '—'}</td>}
      <td className="n">
        <b>{M(l.amount)}</b>
      </td>
    </tr>
  );
  const totalRow = (
    <tr className="total">
      <td />
      <td />
      <td>Total{sum('pcs') > L.length && ` · ${sum('pcs')} pcs`}</td>
      <td className="n">{W(sum('gross_mg'))}</td>
      {hasLess && <td className="n">{W(sum('less_mg'))}</td>}
      <td className="n">{W(sum('net_mg'))}</td>
      <td className="n">{M(sum('metal') + sum('wastage'))}</td>
      <td />
      <td className="n">{M(sum('making'))}</td>
      {hasExtra && <td className="n">{M(sum('stone') + sum('hallmark'))}</td>}
      {hasDisc && <td className="n">{M(sum('discount'))}</td>}
      <td className="n">{M(c.taxable)}</td>
    </tr>
  );
  // The items table; on a split bill page 1 ends with a "continued" row and page 2 has the rest and the total.
  const items = (rows, last) => (
    <div className="box">
      <table className="items">
        <thead>
          <tr>
            {cols.map((h, i) => (
              <th key={h} className={i >= 3 ? 'n' : ''}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows}
          {last ? (
            totalRow
          ) : (
            <tr className="cont">
              <td colSpan={cols.length}>Aage page 2 par jaari…</td>
            </tr>
          )}
        </tbody>
      </table>
      {last && <div className="unit">Weight gram mein · VA = value addition (making) · HM = hallmark charge</div>}
    </div>
  );
  // Old gold, totals, bank / terms / signature: always on the last page.
  const tail = (
    <>
      {c.oldLines.length > 0 && (
        <div className="box keep">
          <div className="band">Purana gold / chandi (exchange)</div>
          <table className="items">
            <thead>
              <tr>
                {['#', 'Item'].map(h => (
                  <th key={h}>{h}</th>
                ))}
                {['Gross wt', 'Net wt', 'Purity', 'Wastage/cut', 'Fine wt', 'Rate/g (24K/999)', 'Value'].map(h => (
                  <th key={h} className="n">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.oldLines.map((o, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>
                    {o.desc || 'Purana gehna'} ({o.metal_type === 'gold' ? 'gold' : 'chandi'})
                  </td>
                  <td className="n">{W(o.gross_mg)}</td>
                  <td className="n">{W(o.net_mg)}</td>
                  <td className="n">{(o.purity_bp / 100).toFixed(2)}%</td>
                  <td className="n">{o.cut_type === 'g' ? W(o.cut) + ' g' : o.cut / 100 + '%'}</td>
                  <td className="n">{W(o.fine_mg)}</td>
                  <td className="n">{M(o.rate)}</td>
                  <td className="n">{M(o.value)}</td>
                </tr>
              ))}
              <tr className="total">
                <td />
                <td>Total (round)</td>
                <td className="n">{W(oldSum('gross_mg'))}</td>
                <td className="n">{W(oldSum('net_mg'))}</td>
                <td />
                <td />
                <td className="n">{W(oldSum('fine_mg'))}</td>
                <td />
                <td className="n">{M(b.old_value)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <div className="nv-sum keep">
        <table className="nv-box">
          <thead>
            <tr>
              <th colSpan={2}>Invoice Summary</th>
            </tr>
            <tr>
              <th>Invoice Details</th>
              <th className="n">Amount</th>
            </tr>
          </thead>
          <tbody>
            <R k="Gross Amount" v={M(grossValue)} />
            {hasDisc && <R k="Less: Discount" v={M(sum('discount'))} />}
            <R k="Taxable Amount" v={M(c.taxable)} />
            <Gst x={b} pct={gstPct} />
            {b.round_off !== 0 && <R k="Round off" v={(b.round_off > 0 ? '' : '-') + M(Math.abs(b.round_off))} />}
            <R k={isInv ? 'Invoice Total' : 'Total'} v={M(b.total)} cls="mid" />
          </tbody>
        </table>
        <table className="nv-box">
          <thead>
            <tr>
              <th colSpan={4}>Settlement Summary</th>
            </tr>
            <tr>
              <th>Transactions</th>
              <th className="n">Amount</th>
              <th>Mode of Receipt</th>
              <th className="n">Amount</th>
            </tr>
          </thead>
          <tbody>
            {settle.map((r, i) => (
              <tr key={i} className={r[0] === 'Net Receivable' ? 'mid' : ''}>
                {r.map((x, j) => (
                  <td key={j} className={j % 2 ? 'n' : ''}>
                    {x}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="box cols words-row">
        <div>
          <b>Amount in words:</b> {words}
        </div>
        <div className="grand">Total : {M(b.payable)}</div>
      </div>
      {b.data.input?.note && (
        <p className="nv-note">
          <b>Note:</b> {b.data.input.note}
        </p>
      )}
      <p className="nv-note">{s.bill.declaration}</p>
      {L.some(l => l.huid) && <div className="nv-stamp">BIS Hallmark with HUID</div>}
      <div className="box cols bottom">
        <div>
          <span className="lbl">Bank details</span>
          <div className="bank">
            {qr && <img src={qr} alt={`UPI QR ₹${M(isInv ? open : b.payable)}`} width={92} height={92} />}
            <div>
              {s.bank.bank && (
                <>
                  Name: {s.bank.bank}
                  {s.bank.branch && ', ' + s.bank.branch}
                  <br />
                </>
              )}
              {s.bank.account_no && (
                <>
                  Account No.: <b>{s.bank.account_no}</b>
                  <br />
                </>
              )}
              {s.bank.ifsc && (
                <>
                  IFSC code: <b>{s.bank.ifsc}</b>
                  <br />
                </>
              )}
              {s.bank.account_name && `Account holder: ${s.bank.account_name}`}
              {qr && (
                <>
                  <br />
                  UPI: {s.upi.id}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="signbox">
          <div className="signspace" />
          <b>Customer Signature</b>
        </div>
        <SignBox s={s} />
      </div>
      <div className="nv-foot">
        Thank you for shopping with us{s.shop.website ? ' · ' + s.shop.website : ''}
        {s.shop.phone ? ' · ' + s.shop.phone : ''}
      </div>
    </>
  );
  return (
    <>
      <article className={`doc inv nv${dense}`}>
        {stamp}
        <InvHeader
          s={s}
          title={isInv ? 'Tax Invoice' : 'Quotation'}
          copy={isInv ? copy : validTill ? 'Valid till ' + validTill : ''}
          left={[
            ['Customer Name', b.customer_name || 'Cash customer'],
            ['Address', b.address],
            ['Mobile', b.mobile],
            ['GSTIN', b.gstin],
            ['PAN', b.pan],
            ['Place of Supply', `${b.state_code || s.shop.state_code}${b.igst ? ' (other state)' : ' - ' + s.shop.state_name}`],
            ['Rate/gram', rates],
            ['S.Exe', b.staff],
          ]}
          pairs={[[isInv ? 'Bill No.' : 'Quotation No.', b.number], ['Bill Date', dmy(b.date)], ...(split ? [['Page', '1 / 2']] : [])]}
        />
        {items(L.slice(0, cut).map(row), cut === L.length)}
        {!split && tail}
      </article>
      {split && (
        <article className={`doc inv nv page2 cont${dense}`}>
          {stamp}
          <InvHeader
            s={s}
            title={isInv ? 'Tax Invoice' : 'Quotation'}
            copy={isInv ? copy : validTill ? 'Valid till ' + validTill : ''}
            left={[['Customer Name', b.customer_name || 'Cash customer']]}
            pairs={[
              [isInv ? 'Bill No.' : 'Quotation No.', b.number],
              ['Bill Date', dmy(b.date)],
              ['Page', '2 / 2'],
            ]}
          />
          {cut < L.length &&
            items(
              L.slice(cut).map((l, i) => row(l, cut + i)),
              true,
            )}
          {tail}
        </article>
      )}
      {isInv && (terms.length > 0 || assurance.length > 0) && <AssurancePage s={s} b={b} terms={terms} assurance={assurance} />}
      {cns.map(cn => (
        <CreditNoteDoc key={cn._id} b={b} cn={cn} s={s} />
      ))}
    </>
  );
}

// Back page of the bill: terms, the shop's assurances, and the customer's trust certificate to tick and sign.
function AssurancePage({ s, b, terms, assurance }) {
  return (
    <article className="doc inv nv page2 nv-assure">
      <div className="nv-brandline">
        <img src={s.shop.logo || '/logo.svg'} alt="" />
        <b>{s.shop.name}</b>
        <span>Bill No. {b.number}</span>
      </div>
      {terms.length > 0 && (
        <>
          <h3>Terms &amp; Conditions</h3>
          <ul>
            {terms.map(t => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
      {assurance.length > 0 && (
        <>
          <h2>{assurance.length} Level Assurance Certificate</h2>
          {assurance.map((a, i) => (
            <p key={a}>
              <b>Assurance {i + 1}</b>
              <br />
              {a}
            </p>
          ))}
          <div className="nv-trust">
            <h3>Customer Trust Certificate</h3>
            {assurance.map((a, i) => (
              <div key={a}>
                ☐ <b>Assurance {i + 1}:</b> {a}
              </div>
            ))}
            <p>I hereby certify and confirm that I was explained the {assurance.length} level jewellery assurance.</p>
            <div className="nv-signrow">
              <span>Date: ____ / ____ / ________</span>
              <span>Name &amp; Signature</span>
            </div>
          </div>
        </>
      )}
      <div className="nv-foot">{[s.shop.name, s.shop.phone, s.shop.email, s.shop.website].filter(Boolean).join(' · ')}</div>
    </article>
  );
}

export function CreditNoteDoc({ b, cn, s }) {
  const gstPct = (Number(s.gst.rate_bp) || 300) / 100;
  return (
    <article className="doc inv nv page2">
      <InvHeader
        s={s}
        title="Credit Note"
        copy="Sales return"
        left={[
          ['Customer Name', b.customer_name || 'Cash customer'],
          ['Mobile', b.mobile],
          ['GSTIN', b.gstin],
          ['Kaaran', cn.reason],
        ]}
        pairs={[
          ['Credit note No.', cn.number],
          ['Date', dmy(cn.date)],
          ['Original Bill No.', b.number],
          ['Bill Date', dmy(b.date)],
        ]}
      />
      <div className="box cols sum">
        <div>
          <span className="lbl">Wapas</span>
          {cn.data?.lines && !cn.data.full ? (
            <>
              <p>Bill {b.number} se ye saamaan wapas liya gaya (stock mein wapas):</p>
              <ul>
                {cn.data.lines.map(i => {
                  const l = b.data.calc.lines[i];
                  return (
                    <li key={i}>
                      {l.desc || (l.metal_type === 'gold' ? 'Gold jewellery' : 'Silver article')} {l.purity}
                      {l.huid ? ` · HUID ${l.huid}` : ''} · {W(l.net_mg)} g · ₹{M(l.amount)}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p>Poora bill {b.number} wapas liya gaya. Gehne stock mein wapas.</p>
          )}
        </div>
        <div className="amounts">
          <table>
            <tbody>
              <R k="Taxable value" v={M(cn.taxable)} />
              <Gst x={cn} pct={gstPct} />
              <R k="Credit note total" v={'₹ ' + M(cn.total)} cls="big" />
              <R k="Customer ko wapas diya" v={M(cn.refund)} cls="mid" />
              {cn.total - cn.refund > 0 && b.party_id && <R k="Khate mein jama (dukaan ko dena)" v={M(cn.total - cn.refund)} />}
            </tbody>
          </table>
        </div>
      </div>
      <div className="box cols bottom two">
        <div>
          Customer signature
          <div className="signspace" />
        </div>
        <SignBox s={s} />
      </div>
    </article>
  );
}
