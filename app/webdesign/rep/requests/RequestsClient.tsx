'use client';

// The contractor's "Request a change" page (W552): his own requests only (the reps Worker scopes GET /requests by user).
import Portal from '../Portal';
import RequestsCore from './RequestsCore';

export default function RequestsClient() {
  return <Portal tab="requests">{() => <RequestsCore admin={false} />}</Portal>;
}
