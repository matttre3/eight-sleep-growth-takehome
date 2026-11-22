import type { RefObject } from 'react'
import { purchaseReassurance } from '../content'

/** Reuse the supplied conditions without inventing badges or extra guarantees. */
export function PurchaseReassurance({ exposureRef }: { exposureRef: RefObject<HTMLDivElement> }) {
  return <div className="purchase-reassurance" ref={exposureRef}>
    {purchaseReassurance.map((item, index) => <div className="purchase-reassurance-item" key={item.title}>
      <svg className="purchase-reassurance-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {index === 0 ? <path d="M20.5 13.2A8.5 8.5 0 0 1 10.8 3.5a8.5 8.5 0 1 0 9.7 9.7Z" /> : <>
          <path d="M3 5h11v12H3zM14 9h4l3 4v4h-7" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" />
        </>}
      </svg>
      <div>
        <p className="purchase-reassurance-title">{item.title}</p>
        <p className="purchase-reassurance-body">{item.body}</p>
      </div>
    </div>)}
  </div>
}
