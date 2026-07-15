/**
 * Shopify App Billing GraphQL Helper Service
 */

const BILLING_MUTATION = `#graphql
  mutation AppPurchaseOneTimeCreate($name: String!, $price: MoneyInput!, $returnUrl: URL!, $test: Boolean) {
    appPurchaseOneTimeCreate(name: $name, price: $price, returnUrl: $returnUrl, test: $test) {
      appPurchaseOneTime {
        id
        status
        confirmationUrl
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const BILLING_QUERY = `#graphql
  query AppPurchaseOneTimeGet($id: ID!) {
    node(id: $id) {
      ... on AppPurchaseOneTime {
        id
        status
        name
        price {
          amount
          currencyCode
        }
      }
    }
  }
`;

const RESTORE_QUERY = `#graphql
  query GetAppPurchases {
    currentAppInstallation {
      oneTimePurchases(first: 50) {
        edges {
          node {
            id
            name
            status
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
`;

/**
 * Request a one-time purchase billing redirect URL from Shopify
 */
export async function createShopifyBillingSession({ admin, name, price, returnUrl, isTest = true }) {
  try {
    const response = await admin.graphql(BILLING_MUTATION, {
      variables: {
        name,
        price: {
          amount: parseFloat(price).toFixed(2),
          currencyCode: "USD"
        },
        returnUrl,
        test: isTest
      }
    });

    const result = await response.json();

    // Log full result for debugging
    if (result.errors || result.data?.appPurchaseOneTimeCreate?.userErrors?.length > 0) {
      console.error("[Billing] GraphQL errors:", JSON.stringify(result.errors || result.data?.appPurchaseOneTimeCreate?.userErrors, null, 2));
    }

    const data = result.data?.appPurchaseOneTimeCreate;

    if (data?.userErrors?.length > 0) {
      throw new Error(data.userErrors[0].message);
    }

    if (!data?.appPurchaseOneTime) {
      throw new Error("Shopify did not return a billing confirmation URL. Check app scopes and billing configuration.");
    }

    return data?.appPurchaseOneTime;
  } catch (error) {
    console.error("Failed to create Shopify billing session:", error?.message || error);
    // Surface the actual graphQL errors if they're buried in the error object
    if (error?.response?.errors?.graphQLErrors) {
      console.error("GraphQL errors:", JSON.stringify(error.response.errors.graphQLErrors, null, 2));
    }
    throw error;
  }
}


/**
 * Fetch a single purchase status from Shopify
 */
export async function getShopifyBillingStatus({ admin, billingId }) {
  try {
    const response = await admin.graphql(BILLING_QUERY, {
      variables: { id: billingId }
    });

    const result = await response.json();
    return result.data?.node;
  } catch (error) {
    console.error("Failed to get Shopify billing status:", error);
    throw error;
  }
}

/**
 * Fetch all past one-time purchases for the current store installation to sync database
 */
export async function getShopifyPurchasesList({ admin }) {
  try {
    const response = await admin.graphql(RESTORE_QUERY);
    const result = await response.json();

    // Surface any GraphQL errors clearly
    if (result.errors) {
      console.error("[Billing] getShopifyPurchasesList GraphQL errors:", JSON.stringify(result.errors, null, 2));
      return [];
    }

    const edges = result.data?.currentAppInstallation?.oneTimePurchases?.edges || [];
    return edges.map(edge => edge.node);
  } catch (error) {
    console.error("[Billing] Failed to query shopify purchases list:", error?.message || error);
    return [];
  }
}

