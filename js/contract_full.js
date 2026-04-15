/* This file injects the full contract HTML into window.FULL_CONTRACT_HTML
   It also normalizes any data-idx attributes (1-based) to 0-based indexes
   so they map correctly to the illegalTerms array used by level3.js. */
(function(){
    const raw = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Residential Tenancy Agreement (Standard Form – Ontario)</title>
  <style>
    body {
      font-family: "Times New Roman", serif;
      line-height: 1.6;
      color: #111;
      max-width: 900px;
      margin: 32px auto;
      padding: 0 24px 48px;
      background: #fff;
    }

    h1 {
      text-align: center;
      font-size: 28px;
      margin-bottom: 24px;
    }

    h2 {
      font-size: 20px;
      margin-top: 28px;
      margin-bottom: 12px;
      border-bottom: 1px solid #ccc;
      padding-bottom: 4px;
    }

    p {
      margin: 8px 0;
    }

    .label {
      font-weight: bold;
    }

    .block {
      margin: 10px 0 16px;
    }

    .checkbox-line {
      margin: 6px 0;
    }

    .indent {
      margin-left: 24px;
    }

    .signature-line {
      margin-top: 20px;
    }

    .illegal-term {
      background: rgba(255, 230, 230, 0.95);
      border: 1px solid #d33;
      border-radius: 4px;
      padding: 1px 4px;
    }

    .small-note {
      font-size: 14px;
    }
  </style>
</head>
<body>
  <h1>Residential Tenancy Agreement (Standard Form – Ontario)</h1>

  <h2>Section 1 – Parties to the Agreement</h2>
  <p>This agreement is made between:</p>
  <div class="block">
    <p><span class="label">Landlord:</span> Michael Thompson</p>
    <p><span class="label">Tenant(s):</span> Puppy Bob</p>
  </div>

  <h2>Section 2 – Rental Unit</h2>
  <p>The landlord agrees to rent to the tenant the following rental unit:</p>
  <div class="block">
    <p><span class="label">Address:</span> 125 Bloor Street West, Unit 1803, Toronto, ON, M5S 1S4</p>
    <p><span class="label">Unit Type:</span> ☑ Condo ☐ Apartment ☐ Basement ☐ House ☐ Room</p>
  </div>
  <p><span class="label">The rental unit includes the following appliances and fixtures:</span></p>
  <p>Refrigerator, stove, dishwasher, washer &amp; dryer, microwave, window coverings</p>

  <h2>Section 3 – Contact Information</h2>
  <div class="block">
    <p><span class="label">Landlord Address for Service:</span> 220 University Street, Ottawa, ON, K2K 1H1</p>
    <p><span class="label">Phone:</span> (613) 555-6666</p>
    <p><span class="label">Email:</span> m.thompson.properties@gmail.com</p>
  </div>
  <div class="block">
    <p><span class="label">Tenant Contact Information:</span></p>
    <p class="indent"><span class="label">Phone:</span> (647) 555-3888</p>
    <p class="indent"><span class="label">Email:</span> puppy.bob@email.com</p>
  </div>

  <h2>Section 4 – Term of Tenancy</h2>
  <div class="block">
    <p class="checkbox-line">☑ Fixed Term</p>
    <p><span class="label">Start Date:</span> May 1, 2026</p>
    <p><span class="label">End Date:</span> April 30, 2027</p>
    <p class="checkbox-line">☐ Month-to-Month Tenancy</p>
  </div>
  <p>If the tenancy is fixed-term, it will continue on a month-to-month basis after the end date unless terminated in accordance with the law.</p>

  <h2>Section 5 – Rent Payment</h2>
  <div class="block">
    <p><span class="label">Monthly Rent:</span> $1,000</p>
    <p><span class="label">Rent Due Date:</span> 1st of each month</p>
    <p><span class="label">Payment Method:</span> E-transfer or cheque</p>
  </div>
  <p>
    <span class="illegal-term" data-idx="1">Tenant is required to provide 12 post-dated cheques upon signing.</span>
  </p>

  <h2>Section 5A – NSF Charges</h2>
  <p>If a rent payment is returned due to insufficient funds, the landlord may charge an administrative fee reflecting actual costs.</p>

  <h2>Section 6 – Services and Utilities</h2>
  <p><span class="label">The landlord will provide:</span></p>
  <p>☑ Heat ☑ Water ☐ Electricity ☑ Air Conditioning</p>
  <p><span class="label">Tenant is responsible for:</span></p>
  <p>Electricity and internet services</p>
  <p>Utility interruptions due to maintenance or unforeseen circumstances do not constitute a breach of this agreement if reasonable efforts are made to restore service.</p>

  <h2>Section 7 – Rent Deposit</h2>
  <p>
    <span class="illegal-term" data-idx="2">The tenant agrees to pay 3 months' rent as a security deposit.</span>
  </p>
  <p>The landlord shall pay interest on the deposit as required by law.</p>

  <h2>Section 8 – Change To The Rental Unit</h2>
  <p>The tenant may install decorative items, such as pictures or window coverings. This is subject to any reasonable restrictions set out in the additional terms.</p>
  <p>The tenant cannot make other changes to the rental unit without the landlord's permission.</p>

  <h2>Section 9 – Key Deposit</h2>
  <p>A refundable key deposit of $150 will be collected for keys and fob access.</p>

  <h2>Section 10 – Smoking</h2>
  <p>☑ Smoking is not permitted</p>
  <p>Tenants shall ensure that smoking does not interfere with reasonable enjoyment of other tenants.</p>

  <h2>Section 11 – Insurance</h2>
  <p>Tenant is advised to obtain tenant insurance for personal property and liability.</p>
  <p>The landlord is not responsible for loss or damage to tenant belongings unless caused by negligence.</p>

  <h2>Section 12 – Assignment and Subletting</h2>
  <p>The tenant may assign or sublet the rental unit with the landlord’s consent, which shall not be unreasonably withheld.</p>
  <p>Requests must be made in writing.</p>

  <h2>Section 13 – Maintenance and Repairs</h2>
  <p>
    <span class="illegal-term" data-idx="3">Tenant is solely responsible for maintaining the rental unit in a good state of repair and complying with health and safety standards.</span>
    The tenant agrees to maintain reasonable cleanliness and promptly report maintenance issues.
  </p>

  <h2>Part N – Landlord’s Entry</h2>
  <p>
    <span class="illegal-term" data-idx="4">Landlord reserves the right to enter for inspection at any time.</span>
  </p>

  <h2>Part Q – Guests</h2>
  <p>
    <span class="illegal-term" data-idx="5">No overnight guests allowed. Extra guests will cost $50/night.</span>
  </p>

  <h2>Section 14 – Rent Increases</h2>
  <p>
    <span class="illegal-term" data-idx="6">The Landlord reserves the right to increase the monthly rent by 10% every six months to adjust for market inflation.</span>
  </p>
  <p>Proper written notice must be provided before any rent increase takes effect.</p>

  <h2>Section 15 – Additional Terms</h2>
  <p>Landlords and tenants can agree to additional terms. Examples may include terms that:</p>
  <ul>
    <li>Require the landlord to make changes to the unit before the tenant moves in, and</li>
    <li>Provide rules for use of common spaces and/or amenities.</li>
  </ul>
  <p>These additional terms should be written in plain language and clearly set out what the landlord or tenant must or must not do to comply with the term.</p>
  <p>
    <span class="illegal-term" data-idx="7">No pets of any kind are allowed in the unit at any time.</span>
  </p>

  <h2>Section 16 – Signatures</h2>
  <div class="signature-line">
    <p><span class="label">Landlord Signature:</span> Michael Thompson</p>
    <p><span class="label">Date:</span> April 11, 2026</p>
  </div>
  <div class="signature-line">
    <p><span class="label">Tenant Signature:</span> ________________________</p>
    <p><span class="label">Date:</span> April 11, 2026</p>
  </div>
</body>
</html>`;

  // create a temporary container to extract body content (ignore DOCTYPE/head)
  const temp = document.createElement('div');
  temp.innerHTML = raw;
  const body = temp.querySelector('body');
  const root = body ? body : temp;

  // ========== FIX data-idx: match each span to illegalTerms by text content ==========
  // The raw HTML data-idx values (1-based, arbitrary) do NOT match the order of
  // the illegalTerms array. We must re-assign data-idx by comparing each span's
  // text content against the canonical phrases in illegalTerms[].
  // This ensures the mapping is always correct regardless of HTML authoring order.
  function normalize(s) {
    return (s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Resolve the illegalTerms array – it's declared with const in data.js,
  // so it lives in the global lexical scope, NOT on window.
  const _terms = (typeof illegalTerms !== 'undefined' && Array.isArray(illegalTerms))
      ? illegalTerms : [];
  console.log('[contract_full] illegalTerms resolved:', _terms.length, 'entries');

  const existingTerms = root.querySelectorAll('.illegal-term');
  existingTerms.forEach(el => {
    const text = normalize(el.textContent);
    let bestIdx = -1;
    let bestScore = 0;
    for (let k = 0; k < _terms.length; k++) {
      const phrase = normalize(_terms[k].phrase);
      if (!phrase) continue;
      // exact or substring match
      if (text === phrase || text.indexOf(phrase) !== -1 || phrase.indexOf(text) !== -1) {
        bestIdx = k;
        bestScore = 1;
        break;
      }
      // word overlap (Jaccard)
      const tWords = text.split(' ').filter(Boolean);
      const pWords = phrase.split(' ').filter(Boolean);
      const pSet = new Set(pWords);
      let common = 0;
      tWords.forEach(w => { if (pSet.has(w)) common++; });
      const union = new Set([...tWords, ...pWords]).size || 1;
      const score = common / union;
      if (score > bestScore) { bestScore = score; bestIdx = k; }
    }
    if (bestIdx >= 0 && bestScore >= 0.4) {
      el.setAttribute('data-idx', String(bestIdx));
    } else {
      el.removeAttribute('data-idx');
      console.warn('[contract_full] could not match illegal-term to illegalTerms:', el.textContent.slice(0, 80));
    }
  });

  // Debug: log what we found
  try {
    console.log('[contract_full] processed', existingTerms.length, 'illegal-term spans');
    existingTerms.forEach(el => {
      console.log('[contract_full]  idx=' + el.getAttribute('data-idx'), el.textContent.slice(0, 80));
    });
  } catch (e) { /* ignore */ }

  // Export the processed body HTML for the renderer
  const bodyHtml = root.innerHTML;
  window.FULL_CONTRACT_HTML = bodyHtml;
})();
