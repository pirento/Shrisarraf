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

// Letterhead for every printed document (shop's reference bill style): shop details as "label : value" + logo,
// then customer rows (left) and number / date (right), then the title. Without customer rows the pairs go on the left.
export default function DocHeader({ s, title, copy = '', left = [], pairs = [] }) {
  const sh = s.shop,
    cust = left.length > 0;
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
          {(cust || copy) && (
            <div className="nv-sec">
              {cust && 'Customer Transactions'}
              {copy && <span>{copy}</span>}
            </div>
          )}
          <KV rows={cust ? left : pairs} />
        </div>
        {cust && <KV rows={pairs} />}
      </div>
      <h2 className="nv-title">{title}</h2>
    </header>
  );
}

export const lines2list = t =>
  String(t || '')
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);
export const SignBox = ({ s }) => (
  <div className="signbox">
    For: {s.shop.name}
    <div className="signspace" />
    <b>Authorized Signatory</b>
  </div>
);
