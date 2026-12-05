import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from "../../components/ui/menubar";
import { cn } from "../../lib/utils";
import Logo from "../../assets/medium-logo.webp";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "../../components/themeToggle/themeToggle";
import { useCustomerAuth } from "../../context/customerAuthContext";

function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { customerToken, customerEmail, signOut } = useCustomerAuth();

  const handleSignOut = () => {
    signOut();
    setMenuOpen(false);
    if (location.pathname.startsWith("/my-orders")) navigate("/");
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setMenuOpen(false);
  };

  const isActive = (path: string | string[]) => {
    const paths = Array.isArray(path) ? path : [path];
    return paths.some((p) => {
      if (p === "/") {
        return location.pathname === "/" || location.pathname === "/collage";
      }
      return location.pathname.startsWith(p);
    });
  };

  const activeClass = "bg-primary text-primary-foreground font-semibold";

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Gift Ideas", path: "/gifts" },
    { label: "Helpful Tips", path: "/tips" },
    { label: "Support", path: "/support" },
    { label: "Settings", path: "/settings" },
  ];

  return (
    <>
      {/* Backdrop */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 dark:bg-black/65 z-40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
    <nav aria-label="Main" className="w-full bg-background border-b border-border shadow-sm relative z-50">
      <div className="flex items-center p-4">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="ml-4 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img src={Logo} alt="Collage Creations home" className="h-12" />
        </Link>

        {/* Desktop menu */}
        <div className="hidden md:flex justify-center flex-1">
          <Menubar>
            <MenubarMenu>
              <MenubarTrigger
                onClick={() => handleNavigation("/")}
                className={cn(isActive("/") && activeClass)}
              >
                Home
              </MenubarTrigger>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger
                onClick={() => handleNavigation("/gifts")}
                className={cn(isActive("/gifts") && activeClass)}
              >
                Gift Ideas
              </MenubarTrigger>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger
                onClick={() => handleNavigation("/tips")}
                className={cn(isActive("/tips") && activeClass)}
              >
                Helpful Tips
              </MenubarTrigger>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger
                className={cn(isActive(["/regular-image-order", "/custom-order"]) && activeClass)}
              >
                Print a Photo
              </MenubarTrigger>
              <MenubarContent>
                <MenubarItem onClick={() => handleNavigation("/regular-image-order")}>
                  Regular Large Format Print
                </MenubarItem>
                <MenubarItem onClick={() => handleNavigation("/custom-order")}>
                  Request Custom Order
                </MenubarItem>
              </MenubarContent>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger
                onClick={() => handleNavigation("/support")}
                className={cn(isActive("/support") && activeClass)}
              >
                Support
              </MenubarTrigger>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger
                onClick={() => handleNavigation("/settings")}
                className={cn(isActive("/settings") && activeClass)}
              >
                Settings
              </MenubarTrigger>
            </MenubarMenu>

            {customerToken ? (
              <MenubarMenu>
                <MenubarTrigger className={cn(isActive("/my-orders") && activeClass)}>
                  Account
                </MenubarTrigger>
                <MenubarContent>
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{customerEmail}</div>
                  <MenubarItem onClick={() => handleNavigation("/my-orders")}>My Orders</MenubarItem>
                  <MenubarItem onClick={handleSignOut}>Sign out</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
            ) : (
              <MenubarMenu>
                <MenubarTrigger
                  onClick={() => handleNavigation("/sign-in")}
                  className={cn(isActive("/sign-in") && activeClass)}
                >
                  Sign in
                </MenubarTrigger>
              </MenubarMenu>
            )}
          </Menubar>
        </div>

        <div className="flex items-center gap-1 ml-auto md:ml-0">
          <ThemeToggle />

          {/* Hamburger button */}
          <button
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown overlay */}
      {menuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-background border-b border-border shadow-lg flex flex-col">
          {navLinks.map(({ label, path }) => (
            <button
              key={path}
              onClick={() => handleNavigation(path)}
              className={cn(
                "text-left px-6 py-3 hover:bg-muted",
                isActive(path) && activeClass
              )}
            >
              {label}
            </button>
          ))}
          <div className="px-6 py-1 text-sm text-muted-foreground font-medium">Print a Photo</div>
          <button
            onClick={() => handleNavigation("/regular-image-order")}
            className={cn("text-left px-8 py-2 hover:bg-muted", isActive("/regular-image-order") && activeClass)}
          >
            Regular Large Format Print
          </button>
          <button
            onClick={() => handleNavigation("/custom-order")}
            className={cn("text-left px-8 py-2 hover:bg-muted mb-2", isActive("/custom-order") && activeClass)}
          >
            Request Custom Order
          </button>
          {customerToken ? (
            <>
              <div className="px-6 py-1 text-sm text-muted-foreground font-medium">
                Signed in as {customerEmail}
              </div>
              <button
                onClick={() => handleNavigation("/my-orders")}
                className={cn("text-left px-8 py-2 hover:bg-muted", isActive("/my-orders") && activeClass)}
              >
                My Orders
              </button>
              <button onClick={handleSignOut} className="text-left px-8 py-2 hover:bg-muted mb-2">
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={() => handleNavigation("/sign-in")}
              className={cn("text-left px-6 py-3 hover:bg-muted", isActive("/sign-in") && activeClass)}
            >
              Sign in
            </button>
          )}
        </div>
      )}
    </nav>
    </>
  );
}

export default NavBar;
