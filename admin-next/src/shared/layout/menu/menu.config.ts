import type { MenuItem } from "./menu.types";

/**
 * Generated from Theia-Admin-Angular/src/app/components/layouts/sidebar/menu.ts.
 * Same labels, order, links, permissions and visibility flags. Differences: ids and parentIds are
 * dropped (unused), 'bx-*' icon names are kept as keys for icons.ts, and the double slash in
 * '/role-management//edit-role' is fixed.
 */
export const MENU: MenuItem[] = [
  {
    label: "Menu",
    isTitle: true,
  },
  {
    label: "Dashboard",
    icon: "bx-home-circle",
    link: "/dashboard",
    production: true,
  },
  {
    label: "Account Info",
    icon: "bx-user",
    link: "/vendor/account-info",
    production: false,
  },
  {
    isLayout: true,
    production: false,
  },
  {
    label: "Apps",
    isTitle: true,
    production: false,
  },
  {
    label: "Role management",
    icon: "bxs-door-open",
    production: true,
    subItems: [
      {
        label: "Role List",
        link: "/role-management/role-list",
        permission: "VIEW",
      },
      {
        label: "Create Role",
        link: "/role-management/create-role",
        sublink: "/role-management/edit-role",
        permission: "ADD",
      },
      {
        label: "Retailer Role Assign",
        link: "/role-management/vendor-role-assign",
        permission: "VIEW",
        visibleFor: ["admin"],
      },
    ],
  },
  {
    label: "User Management",
    icon: "bxs-user-rectangle",
    production: true,
    subItems: [
      {
        label: "Patients List",
        link: "/user-management/user-list",
        permission: "VIEW",
      },
      {
        label: "Retailers List",
        link: "/user-management/supplier-list",
        permission: "VIEW",
        visibleFor: ["admin"],
      },
    ],
  },
  {
    label: "Mail Management",
    icon: "bxs-user-rectangle",
    production: true,
    subItems: [
      {
        label: "Templates",
        link: "/custom-mail/custom-mail",
        permission: "VIEW",
      },
      {
        label: "Custom mails",
        link: "/custom-mail/mail-template",
        permission: "VIEW",
      },
    ],
  },
  {
    // Push notifications to customers: an admin sends to everyone or to chosen customers, a retailer (or its staff) to
    // the followers of one of its stores. Role module "Notification Management" (VIEW, ADD, DELETE).
    label: "Notification Management",
    icon: "bx-bell",
    production: true,
    subItems: [
      {
        label: "Send Notification",
        link: "/notification-management/send-notification",
        permission: "ADD",
        alsoRequires: ["VIEW"],
      },
      {
        label: "Sent Notifications",
        link: "/notification-management/sent-notifications",
        permission: "VIEW",
      },
    ],
  },
  {
    label: "Product",
    icon: "bxs-shopping-bags",
    production: true,
    subItems: [
      {
        label: "Medicines List",
        link: "/product/product-list",
        permission: "VIEW",
      },
      {
        label: "Add Medicine",
        link: "/product/add-products",
        permission: "ADD",
      },
      {
        label: "Bulk Medicine Upload",
        link: "/product/bulk-upload",
        permission: "ADD",
      },
      {
        label: "Divisions",
        link: "/division/division-list",
        permission: "VIEW",
      },
      {
        label: "Salts",
        link: "/salt/salt-list",
        permission: "VIEW",
      },
    ],
  },
  {
    label: "Packing",
    icon: "bxs-zap",
    production: true,
    subItems: [
      {
        label: "Packing List",
        link: "/packing/packing-list",
        permission: "VIEW",
      },
      {
        label: "Add Packing",
        link: "/packing/add-packing",
        permission: "ADD",
      },
    ],
  },
  {
    label: "Store",
    icon: "bx-store",
    production: true,
    subItems: [
      {
        label: "Store List",
        link: "/store/store-list",
        permission: "VIEW",
      },
      {
        label: "Add Store",
        link: "/store/add-store",
        permission: "ADD",
      },
    ],
  },
  {
    label: "Staff Member",
    icon: "bxs-user-rectangle",
    production: true,
    subItems: [
      {
        label: "Staff-Member List",
        link: "/staff-member/staff-member-list",
        permission: "VIEW",
      },
      {
        label: "Add Staff-Member",
        link: "/staff-member/add-staff-member",
        permission: "ADD",
      },
    ],
  },
  {
    label: "Category",
    icon: "bx-usb",
    production: true,
    subItems: [
      {
        label: "Add Category",
        link: "/category/add-category",
        permission: "VIEW",
      },
      {
        label: "Category List",
        link: "/category/category-list",
        permission: "ADD",
      },
      {
        label: "Category Tree",
        link: "/category/category-tree",
        permission: "VIEW",
      },
    ],
  },
  {
    label: "Promo Code",
    icon: "bx-barcode",
    production: true,
    subItems: [
      {
        label: "Recurrence",
        link: "/recurring-purchases/recurrence",
        permission: "VIEW",
        visibleFor: ["admin"],
      },
      {
        label: "Add Promo Code",
        link: "/promocode/add-promocode",
        permission: "ADD",
      },
      {
        label: "Promo Code List",
        link: "/promocode/promocode-list",
        permission: "VIEW",
      },
      {
        label: "Add Recurring Promo",
        link: "/recurring-purchases/add-recurring-purchase",
        permission: "ADD",
      },
      {
        label: "Recurring Purchase Promo",
        link: "/recurring-purchases/recurring-purchase-list",
        permission: "VIEW",
      },
    ],
  },
  // Sub Admin is not needed for now: its pages stay in the app, only the menu entry is off.
  // {
  //   label: "Sub Admin",
  //   icon: "bxs-user-rectangle",
  //   production: true,
  //   subItems: [
  //     {
  //       label: "Add Sub Admin",
  //       link: "/subadmin/add-subadmin",
  //       permission: "ADD",
  //     },
  //     {
  //       label: "Sub Admin List",
  //       link: "/subadmin/subadmin-list",
  //       permission: "VIEW",
  //     },
  //   ],
  // },
  {
    label: " CMS Pages",
    icon: "bx-money",
    production: true,
    subItems: [
      {
        label: "  Cms Create",
        link: "/cms/cms-create",
        permission: "ADD",
      },
      {
        label: "Cms List",
        link: "/cms/cms-pages-list",
        permission: "VIEW",
      },
    ],
  },
  {
    label: "Category Management",
    icon: "bx-usb",
    production: true,
    subItems: [
      {
        label: "Dropdown Category",
        link: "/categorymanagement/dropdown-category",
        permission: "EDIT",
      },
      {
        label: "Sidebar Category",
        link: "/categorymanagement/sidebar-category",
        permission: "EDIT",
      },
    ],
  },
  {
    label: "Calendar",
    icon: "bx-calendar",
    link: "/calendar",
    production: false,
  },
  {
    label: "Chat",
    icon: "bx-chat",
    isChatTrigger: true,
    production: true,
  },
  {
    label: "Ecommerce",
    icon: "bx-store",
    production: false,
    subItems: [
      {
        label: "Products",
        link: "/ecommerce/products",
      },
      {
        label: "Product Detail",
        link: "/ecommerce/product-detail",
      },
      {
        label: "Orders",
        link: "/ecommerce/orders",
      },
      {
        label: "Customers",
        link: "/ecommerce/customers",
      },
      {
        label: "Cart",
        link: "/ecommerce/cart",
      },
      {
        label: "Checkout",
        link: "/ecommerce/checkout",
      },
      {
        label: "Shops",
        link: "/ecommerce/shops",
      },
      {
        label: "Add Product",
        link: "/ecommerce/add-product",
      },
    ],
  },
  {
    label: "Crypto",
    icon: "bx-bitcoin",
    production: false,
    subItems: [
      {
        label: "Wallet",
        link: "/crypto/wallet",
      },
      {
        label: "Buy/Sell",
        link: "/crypto/buy-sell",
      },
      {
        label: "Exchange",
        link: "/crypto/exchange",
      },
      {
        label: "Lending",
        link: "/crypto/lending",
      },
      {
        label: "Orders",
        link: "/crypto/orders",
      },
      {
        label: "KYC Application",
        link: "/crypto/kyc-application",
      },
      {
        label: "ICO Landing",
        link: "/crypto-ico-landing",
      },
    ],
  },
  {
    label: "Email",
    icon: "bx-envelope",
    production: false,
    subItems: [
      {
        label: "Inbox",
        link: "/email/inbox",
      },
      {
        label: "Read Email",
        link: "/email/read",
      },
    ],
  },
  {
    label: "Invoices",
    icon: "bx-receipt",
    production: false,
    subItems: [
      {
        label: "Invoice List",
        link: "/invoices/list",
      },
      {
        label: "Invoice Detail",
        link: "/invoices/detail",
      },
    ],
  },
  {
    label: "Projects",
    icon: "bx-briefcase-alt-2",
    production: false,
    subItems: [
      {
        label: "Projects Grid",
        link: "/projects/grid",
      },
      {
        label: "Projects List",
        link: "/projects/list",
      },
      {
        label: "Project Overview",
        link: "/projects/overview",
      },
      {
        label: "Create New",
        link: "/projects/create",
      },
    ],
  },
  {
    label: "Tasks",
    icon: "bx-task",
    production: false,
    subItems: [
      {
        label: "Task List",
        link: "/tasks/list",
      },
      {
        label: "Kanban Board",
        link: "/tasks/kanban",
      },
      {
        label: "Create Task",
        link: "/tasks/create",
      },
    ],
  },
  {
    label: "Contacts",
    icon: "bxs-user-detail",
    production: false,
    subItems: [
      {
        label: "User Grid",
        link: "/contacts/grid",
      },
      {
        label: "User List",
        link: "/contacts/list",
      },
      {
        label: "Profile",
        link: "/contacts/profile",
      },
    ],
  },
  {
    label: "Pages",
    isTitle: true,
    production: false,
  },
  {
    label: "Authentication",
    icon: "bx-user-circle",
    production: false,
    subItems: [
      {
        label: "Login",
        link: "/pages/login-1",
      },
      {
        label: "Register",
        link: "/pages/register-1",
      },
      {
        label: "Recover Password",
        link: "/pages/recoverpwd-1",
      },
      {
        label: "Lock Screen",
        link: "/pages/lock-screen-1",
      },
    ],
  },
  {
    label: "Utility",
    icon: "bx-file",
    production: false,
    subItems: [
      {
        label: "Starter Page",
        link: "/pages/starter",
      },
      {
        label: "Maintenance",
        link: "/pages/maintenance",
      },
      {
        label: "Timeline",
        link: "/pages/timeline",
      },
      {
        label: "FAQs",
        link: "/pages/faqs",
      },
      {
        label: "Pricing",
        link: "/pages/pricing",
      },
      {
        label: "Error 404",
        link: "/pages/404",
      },
      {
        label: "Error 500",
        link: "/pages/500",
      },
    ],
  },
  {
    label: "Components",
    isTitle: true,
    production: false,
  },
  {
    label: "UI Elements",
    icon: "bx-tone",
    production: false,
    subItems: [
      {
        label: "Alerts",
        link: "/ui/alerts",
      },
      {
        label: "Buttons",
        link: "/ui/buttons",
      },
      {
        label: "Cards",
        link: "/ui/cards",
      },
      {
        label: "Carousel",
        link: "/ui/carousel",
      },
      {
        label: "Dropdowns",
        link: "/ui/dropdowns",
      },
      {
        label: "Grid",
        link: "/ui/grid",
      },
      {
        label: "Images",
        link: "/ui/images",
      },
      {
        label: "Modals",
        link: "/ui/modals",
      },
      {
        label: "Range Slider",
        link: "/ui/rangeslider",
      },
      {
        label: "Progress Bars",
        link: "/ui/progressbar",
      },
      {
        label: "Sweet-Alert",
        link: "/ui/sweet-alert",
      },
      {
        label: "Tabs & Accordions",
        link: "/ui/tabs-accordions",
      },
      {
        label: "Typography",
        link: "/ui/typography",
      },
      {
        label: "Video",
        link: "/ui/video",
      },
      {
        label: "General",
        link: "/ui/general",
      },
      {
        label: "Colors",
        link: "/ui/colors",
      },
      {
        label: "Image Cropper",
        link: "/ui/image-crop",
      },
    ],
  },
  {
    label: "Forms",
    icon: "bxs-eraser",
    production: false,
    subItems: [
      {
        label: "Form Elements",
        link: "/form/elements",
      },
      {
        label: "Form Validation",
        link: "/form/validation",
      },
      {
        label: "Form Advanced",
        link: "/form/advanced",
      },
      {
        label: "Form Editors",
        link: "/form/editor",
      },
      {
        label: "Form File Upload",
        link: "/form/uploads",
      },
      {
        label: "Form Repeater",
        link: "/form/repeater",
      },
      {
        label: "Form Wizard",
        link: "/form/wizard",
      },
      {
        label: "Form Mask",
        link: "/form/mask",
      },
    ],
  },
  {
    label: "Tables",
    icon: "bx-list-ul",
    production: false,
    subItems: [
      {
        label: "Basic Tables",
        link: "/tables/basic",
      },
      {
        label: "Advanced Table",
        link: "/tables/advanced",
      },
    ],
  },
  {
    label: "Charts",
    icon: "bxs-bar-chart-alt-2",
    production: false,
    subItems: [
      {
        label: "Apex charts",
        link: "/charts/apex",
      },
      {
        label: "Chartjs Chart",
        link: "/charts/chartjs",
      },
      {
        label: "Chartist Chart",
        link: "/charts/chartist",
      },
      {
        label: "E - Chart",
        link: "/charts/echart",
      },
    ],
  },
  {
    label: "Icons",
    icon: "bx-aperture",
    production: false,
    subItems: [
      {
        label: "Boxicons",
        link: "/icons/boxicons",
      },
      {
        label: "Material Design",
        link: "/icons/materialdesign",
      },
      {
        label: "Dripicons",
        link: "/icons/dripicons",
      },
      {
        label: "Font awesome",
        link: "/icons/fontawesome",
      },
    ],
  },
  {
    label: "Maps",
    icon: "bx-map",
    production: false,
    subItems: [
      {
        label: "Google Maps",
        link: "/maps/google",
      },
    ],
  },
  {
    label: "Multi Level",
    icon: "bx-share-alt",
    production: false,
    subItems: [
      {
        label: "Level 1.1",
      },
      {
        label: "Level 1.2",
        subItems: [
          {
            label: "Level 2.1",
          },
          {
            label: "Level 2.2",
          },
        ],
      },
    ],
  },
  {
    label: "Order Management",
    icon: "bx-store",
    production: true,
    subItems: [
      {
        label: "Orders List",
        link: "/order-management/orders",
        permission: "VIEW",
      },
    ],
  },
  {
    label: "Report",
    icon: "bx-money",
    production: true,
    subItems: [
      { label: "Orders Report", link: "/report/orders-report", permission: "VIEW" },
      { label: "Sales Report", link: "/report/sales-report", permission: "VIEW" },
    ],
  },
  {
    // Membership billing for vendors and their staff (the Angular "Account Options" sidebar). Admins have no membership.
    label: "Subscriptions",
    icon: "bx-receipt",
    production: false,
    subItems: [
      {
        label: "Payment History",
        link: "/payment-history",
        permission: "VIEW",
        visibleFor: ["vendor", "staff"],
      },
    ],
  },
  {
    label: "Payment Methods",
    icon: "bx-credit-card",
    production: true,
    subItems: [
      {
        label: "Payment Methods List",
        link: "/payment-methods/savecards",
        permission: "VIEW",
      },
      {
        label: "Add Payment Method",
        link: "/payment-methods/add-payment-method",
        permission: "ADD",
      },
    ],
  },
];
