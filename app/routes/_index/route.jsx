import { redirect, Form, useLoaderData } from "react-router";
import { login } from "../../shopify.server";
import styles from "./styles.module.css";

export const loader = async ({ request }) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return { showForm: Boolean(login) };
};

export default function App() {
  const { showForm } = useLoaderData();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <span className={styles.badge}>Shopify Theme Extension</span>
        <h1 className={styles.heading}>Section Craft</h1>
        <p className={styles.text}>
          Craft stunning Shopify pages with our library of high-converting, premium, 
          customizable sections. Injected securely into your theme in one-click.
        </p>
        
        {showForm && (
          <div className={styles.formCard}>
            <Form className={styles.form} method="post" action="/auth/login">
              <div className={styles.label}>
                <span className={styles.labelSpan}>Shop Domain</span>
                <input 
                  className={styles.input} 
                  type="text" 
                  name="shop" 
                  placeholder="my-shop-domain.myshopify.com"
                  required
                />
                <span className={styles.hint}>e.g: store-name.myshopify.com</span>
              </div>
              <button className={styles.button} type="submit">
                Install & Get Started
              </button>
            </Form>
          </div>
        )}
        
        <ul className={styles.list}>
          <li className={styles.listItem}>
            <strong className={styles.listItemTitle}>⚡ Secure 1-Click Install</strong>
            <p className={styles.listItemText}>
              No code editor needed. Install blocks directly into your customizer securely using the official Shopify Theme Assets API.
            </p>
          </li>
          <li className={styles.listItem}>
            <strong className={styles.listItemTitle}>💎 Premium Library</strong>
            <p className={styles.listItemText}>
              Get access to custom-built heroes, video backgrounds, FAQ accordions, and pricing grids designed to maximize conversions.
            </p>
          </li>
          <li className={styles.listItem}>
            <strong className={styles.listItemTitle}>🚀 Native Performance</strong>
            <p className={styles.listItemText}>
              Clean, dependency-free Liquid code. Zero impact on PageSpeed metrics compared to heavy JavaScript page builder apps.
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
