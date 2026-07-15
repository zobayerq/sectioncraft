export async function getThemes(admin) {
  const response = await admin.graphql(
    `#graphql
    query getThemes {
      themes(first: 50) {
        edges {
          node {
            id
            name
            role
          }
        }
      }
    }`
  );
  
  const parsedResponse = await response.json();
  
  if (parsedResponse.data?.themes?.edges) {
    return parsedResponse.data.themes.edges.map(edge => {
      const gid = edge.node.id;
      const numericId = gid.split("/").pop();
      return {
        id: numericId,
        gid: gid,
        name: edge.node.name,
        role: edge.node.role,
      };
    });
  }
  return [];
}
