/**
 * Pattern: tenant isolation by construction.
 * Simplified illustration, rewritten for this page (not a production file).
 *
 * Every tenant-owned row has an `agencyId`. Instead of trusting each query to remember it,
 * queries are built through `scoped()`, which refuses to run without one.
 */
type Filter = Record<string, unknown>;

export function scoped<T extends Filter>(agencyId: string | undefined, where: T = {} as T): T & { agencyId: string } {
  if (!agencyId) throw new Error('agencyId is required for tenant-owned queries');

  for (const [key, value] of Object.entries(where)) {
    // `undefined` is how a missing id sneaks in. Many ORMs drop it silently and the query
    // then matches every row. Fail loudly. (`null` is allowed and means IS NULL.)
    if (value === undefined) throw new Error(`Filter "${key}" is undefined and would widen the query`);
  }

  // Spread the caller's filter first, so it can never override the tenant.
  return { ...where, agencyId };
}

// Usage:
//   const conversation = await conversations.findOne({
//     where: scoped(session.agencyId, { id: params.conversationId }),
//   });
//
// The test that matters:
//   it('does not return another agency\'s conversation', async () => {
//     const other = await makeConversation({ agencyId: 'agency-b' });
//     const found = await conversations.findOne({ where: scoped('agency-a', { id: other.id }) });
//     expect(found).toBeNull();
//   });
