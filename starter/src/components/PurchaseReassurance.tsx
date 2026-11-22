import type { RefObject } from 'react'
import { purchaseReassurance } from '../content'

/** Reuse the supplied conditions without inventing badges or extra guarantees. */
export function PurchaseReassurance({ exposureRef }: { exposureRef: RefObject<HTMLDivElement> }) {
  return <div className="purchase-reassurance" ref={exposureRef}>
    {purchaseReassurance.map(item => <div key={item.title}>
      <p className="purchase-reassurance-title">{item.title}</p>
      <p className="purchase-reassurance-body">{item.body}</p>
    </div>)}
  </div>
}
