'use client';

// Nic's "Change requests" page (W552): his own requests (filed from his account, they are his words to the work queue) and
// everyone's, with who filed each and the work item a request became.
import Shell from '../Shell';
import RequestsCore from '../../rep/requests/RequestsCore';

export default function RequestsClient() {
  return <Shell page="requests">{() => <RequestsCore admin />}</Shell>;
}
