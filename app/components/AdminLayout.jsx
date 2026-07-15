import { Frame, Navigation, TopBar, ActionList } from "@shopify/polaris";
import { useLocation, useNavigate } from "react-router";
import { useState, useCallback } from "react";

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuActive, setUserMenuActive] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const toggleUserMenu = useCallback(() => setUserMenuActive((active) => !active), []);
  const toggleSearch = useCallback(() => setSearchActive((active) => !active), []);

  const handleSearchChange = useCallback((value) => {
    setSearchValue(value);
  }, []);

  const userMenuMarkup = (
    <TopBar.UserMenu
      actions={[
        { items: [{ content: 'Profile', onAction: () => navigate('/app/profile') }] },
        { items: [{ content: 'Store Settings', onAction: () => navigate('/app/admin/settings') }] },
      ]}
      name="Admin"
      detail="Section Craft"
      initials="SC"
      open={userMenuActive}
      onToggle={toggleUserMenu}
    />
  );

  const searchFieldMarkup = (
    <TopBar.SearchField
      onChange={handleSearchChange}
      value={searchValue}
      placeholder="Search sections, logs, settings..."
      showFocusBorder
    />
  );

  const topBarMarkup = (
    <TopBar
      showNavigationToggle
      userMenu={userMenuMarkup}
      searchField={searchFieldMarkup}
      searchResultsVisible={searchActive}
      onSearchResultsDismiss={toggleSearch}
    />
  );

  const isSelected = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  const navigationMarkup = (
    <Navigation location={location.pathname}>
      <Navigation.Section
        title="Overview"
        items={[
          {
            url: '/app/admin',
            label: 'Command Center',
            icon: () => <span style={{fontSize: '18px'}}>⌘</span>,
            selected: location.pathname === '/app/admin',
          },
          {
            url: '/app/admin/analytics',
            label: 'Analytics',
            icon: () => <span style={{fontSize: '18px'}}>📈</span>,
            selected: isSelected('/app/admin/analytics'),
          },
        ]}
      />
      <Navigation.Section
        title="Catalog"
        items={[
          {
            url: '/app/admin/sections',
            label: 'Sections',
            icon: () => <span style={{fontSize: '18px'}}>🧩</span>,
            selected: isSelected('/app/admin/section'),
          },
          {
            url: '/app/admin/categories',
            label: 'Categories',
            icon: () => <span style={{fontSize: '18px'}}>📁</span>,
            selected: isSelected('/app/admin/categories'),
          },
          {
            url: '/app/admin/tags',
            label: 'Tags',
            icon: () => <span style={{fontSize: '18px'}}>🏷️</span>,
            selected: isSelected('/app/admin/tags'),
          },
        ]}
      />
      <Navigation.Section
        title="Commerce"
        items={[
          {
            url: '/app/admin/purchases',
            label: 'Purchases',
            icon: () => <span style={{fontSize: '18px'}}>💳</span>,
            selected: isSelected('/app/admin/purchases'),
          },
          {
            url: '/app/admin/licenses',
            label: 'Licenses',
            icon: () => <span style={{fontSize: '18px'}}>🔑</span>,
            selected: isSelected('/app/admin/licenses'),
          },
          {
            url: '/app/admin/merchants',
            label: 'Merchants',
            icon: () => <span style={{fontSize: '18px'}}>🏪</span>,
            selected: isSelected('/app/admin/merchants'),
          },
        ]}
      />
      <Navigation.Section
        title="System"
        items={[
          {
            url: '/app/admin/blog',
            label: 'Blog CMS',
            icon: () => <span style={{fontSize: '18px'}}>📝</span>,
            selected: isSelected('/app/admin/blog'),
          },
          {
            url: '/app/admin/history',
            label: 'Install History',
            icon: () => <span style={{fontSize: '18px'}}>⏱️</span>,
            selected: isSelected('/app/admin/history'),
          },
          {
            url: '/app/admin/audit',
            label: 'Audit Logs',
            icon: () => <span style={{fontSize: '18px'}}>📋</span>,
            selected: isSelected('/app/admin/audit'),
          },
          {
            url: '/app/admin/settings',
            label: 'Settings',
            icon: () => <span style={{fontSize: '18px'}}>⚙️</span>,
            selected: isSelected('/app/admin/settings'),
          },
        ]}
      />
    </Navigation>
  );

  return (
    <Frame topBar={topBarMarkup} navigation={navigationMarkup}>
      {children}
    </Frame>
  );
}
