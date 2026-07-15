const shop = "sectioncraft-store.myshopify.com";
const accessToken = "shpua_21fedd3d2b8e6ee9d9bf11f65c689a35";
const apiVersion = "2023-10";

async function test() {
  console.log("Fetching themes...");
  const gqlUrl = `https://${shop}/admin/api/${apiVersion}/graphql.json`;
  
  const themeRes = await fetch(gqlUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({
      query: `
        query {
          themes(first: 10) {
            edges {
              node {
                id
                name
                role
              }
            }
          }
        }
      `
    })
  });
  
  const themeData = await themeRes.json();
  if (themeData.errors) {
    console.error("GraphQL Error:", themeData.errors);
    return;
  }
  
  const themes = themeData.data.themes.edges.map(e => e.node);
  console.log("Found themes:", themes.map(t => `${t.name} (${t.id})`));
  
  if (themes.length === 0) return;
  
  // Pick the first theme (MAIN)
  const targetTheme = themes[0];


  const key = "assets/sectioncraft-test.css";
  const value = "body { background: red; }";

  const upsertMutation = `
    mutation themeFilesUpsert($files: [OnlineStoreThemeFilesUpsertFileInput!]!, $themeId: ID!) {
      themeFilesUpsert(themeId: $themeId, files: $files) {
        upsertedThemeFiles {
          filename
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  console.log(`Executing themeFilesUpsert GraphQL mutation...`);

  const uploadRes = await fetch(gqlUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({
      query: upsertMutation,
      variables: {
        themeId: targetTheme.id,
        files: [{
          filename: key,
          body: {
            type: "TEXT",
            value: value
          }
        }]
      }
    }),
  });
  
  const status = uploadRes.status;
  const bodyText = await uploadRes.text();
  console.log("GraphQL Response Status:", status);
  console.log("GraphQL Response Body:", bodyText);
}

test().catch(console.error);
