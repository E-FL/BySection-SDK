// A support ticket branches on urgency. A second edit adds the shared follow-up.
export const draft = {
  purpose: 'Route requests by urgency and confirm the resolution with the customer.',
  nodes: [
    { id: 'intake', label: 'New request', position: { x: 0, y: 100 } },
    { id: 'triage', label: 'Triage', position: { x: 264, y: 100 } },
    { id: 'urgent', label: 'Page on-call', position: { x: 574, y: 0 } },
    { id: 'queue', label: 'Support queue', position: { x: 574, y: 200 } }
  ],
  edges: [
    { id: 'a', source: 'intake', target: 'triage' },
    { id: 'b', source: 'triage', target: 'urgent', label: 'Urgent' },
    { id: 'c', source: 'triage', target: 'queue', label: 'Routine' }
  ]
};
export const change = {
  expectedRevision: 1,
  nodes: [{ id: 'confirm', label: 'Confirm resolution', width: 246, position: { x: 888, y: 100 } }],
  edges: [
    { id: 'd', source: 'urgent', target: 'confirm' },
    { id: 'e', source: 'queue', target: 'confirm' }
  ]
};

export function withConnectors(edit) {
  return {
    ...edit,
    edges: edit.edges.map(edge => ({
      ...edge,
      data: { kind: edge.source === 'triage' ? 'branch' : 'success' }
    }))
  };
}
