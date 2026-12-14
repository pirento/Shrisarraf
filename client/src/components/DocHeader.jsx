// Letterhead for every printed document: title line, then one boxed frame (like the shop's old bills).
// pairs: [label, value] cells on the right (invoice no, date, ...).
export default function DocHeader({ s, title, copy = '', pairs = [] }) {
  const sh = s.shop,
    cells = pairs.filter(([k]) => k);
  return (
    <>
      <div className="tx-title">
        <span />
        <h2>{title}</h2>
        <span className="copy">{copy}</span>
      </div>
      <div className="box cols head">
        <div className="shop">
          <img src={sh.logo || '/logo.svg'} alt="" />
          <div>
            <h1>{sh.name}</h1>
            <div>{sh.address}</div>
            {(sh.phone || sh.email) && <div>{[sh.phone && 'Phone: ' + sh.phone, sh.email].filter(Boolean).join(' · ')}</div>}
            {sh.gstin && (
              <div>
                GSTIN: <b>{sh.gstin}</b>
                {sh.pan && ' · PAN: ' + sh.pan}
              </div>
            )}
            <div>
              State: {sh.state_code}-{sh.state_name}
            </div>
          </div>
        </div>
        <div className={`meta ${cells.length % 2 ? 'odd' : ''}`}>
          {cells.map(([k, v], i) => (
            <div key={k} className={cells.length % 2 && i === cells.length - 1 ? 'wide' : ''}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export const lines2list = t =>
  String(t || '')
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);
// Sign box: the round shop stamp (Settings → Bill) beside the owner's signature (Settings → Dukaan).
export const SignBox = ({ s }) => (
  <div className="signbox">
    For: {s.shop.name}
    <div className="signspace">
      {s.bill?.stamp !== false && <Stamp />}
      {s.shop.signature && <img className="sign" src={s.shop.signature} alt="Signature" />}
    </div>
    <b>Authorized Signatory</b>
  </div>
);

// Round shop stamp (client/public/stamp.svg): shop name, Sonha Bazar, Basti (U.P.) and GSTIN.
export function Stamp() {
  return <img className="seal" src="/stamp.svg" alt="Mohar: Shri Sanjay Jewellers" />;
}
