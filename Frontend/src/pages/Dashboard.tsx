import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Car,
  Plane,
  Calendar,
  Briefcase,
  PartyPopper,
  Navigation,
  User,
  History,
  Bell,      
  HeadphonesIcon,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button"; // You can create this as a wrapper over lucide icons
import { appCardSurface, appPageBackground, appPageBody, appTopNav, appTopNavInner } from "@/lib/app-shell";
import { defaultServiceAvailability, fetchServiceAvailability } from "@/lib/serviceAvailability";
import { logoutUser } from "@/lib/authSession";

const Dashboard = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [serviceAvailability, setServiceAvailability] = useState(defaultServiceAvailability);
  const navigate = useNavigate();
  const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

  const services = [
    {
      id: "rent-car",
      title: "Rent a Car",
      description: "Choose from our premium fleet of vehicles",
      icon: Car,
      img: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8",
      route: "/service/rent-car",
      buttonText: "Book Now",
    },
    {
      id: "airport",
      title: "Airport Services",
      description: "Reliable airport transfers with professional drivers",
      icon: Plane,
    img: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05",
    route: "/airport-services",
      buttonText: "Schedule Pickup",
    },
    // {
    //   id: "intercity",
    //   title: "Intercity Travel",
    //   description: "Comfortable intercity transportation services",
    //   icon: MapPin,
    //   img: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d",
    //   route: "/service/intercity",
    //   buttonText: "Plan Journey",
    // },
    {
      id: "trip",
      title: "Trip Planning",
      description: "Customize your perfect travel itinerary",
      icon: Calendar,
      img: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800",
      route: "/service/trip",
      buttonText: "Start Planning",
    },
    // {
    //   id: "corporate",
    //   title: "Corporate Driver",
    //   description: "Professional drivers for business travel",
    //   icon: Briefcase,
    //   img: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85",
    //   route: "/service/corporate",
    //   buttonText: "Book Service",
    // },
    // {
    //   id: "events",
    //   title: "Events",
    //   description: "Transportation solutions for special events",
    //   icon: PartyPopper,
    //   img: "https://images.unsplash.com/photo-1511578314322-379afb476865",
    //   route: "/service/events",
    //   buttonText: "Plan Event",
    // },
    {
      id: "outstation",
      title: "City-to-City",
      description: "Long-distance travel between major cities",
      icon: Navigation,
      img: "https://images.unsplash.com/photo-1519003722824-194d4455a60c",
      route: "/service/outstation",
      buttonText: "Reserve Now",
    },
  ];

  useEffect(() => {
    const fetchAvailability = async () => {
      const data = await fetchServiceAvailability(baseURL);
      setServiceAvailability(data);
    };
    fetchAvailability();
  }, [baseURL]);

  const navItems = [
    { title: "Rides", icon: History, route: "/rides" }, 
    { title: "Support", icon: HeadphonesIcon, route: "/support" },
    // { title: "Notifications", icon: Bell, route: "/notifications" },
    { title: "Account", icon: User, route: "/account" },

  ];

  const handleLogout = () => logoutUser("/");

  return (
    <div className={appPageBackground}>
      {/* Top Navbar */}
      <nav className={appTopNav}>
        <div className={appTopNavInner}>
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 rounded-lg py-1 pr-2 text-left hover:bg-orange-50/80"
            onClick={handleLogout}
            aria-label="SkyMove Taxis — Home"
          >
            <img src="/LOGO.svg" alt="" className="h-8 w-auto shrink-0" aria-hidden />
            <span className="truncate font-semibold text-gray-900 sm:text-lg">SkyMove Taxis</span>
          </button>
          <div className="hidden md:flex items-center gap-0">
            {navItems.map((item) => (
              <Button
                key={item.title}
                variant="ghost"
                className="rounded-lg text-gray-700 hover:bg-orange-50 hover:text-[#f97015]"
                onClick={() => navigate(item.route)}
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </Button>
            ))}
            <Button
              variant="ghost"
              className="rounded-lg text-gray-700 hover:bg-orange-50 hover:text-[#f97015]"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden px-4 py-2 border-t">
            {navItems.map((item) => (
              <Button
                key={item.title}
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  navigate(item.route);
                  setMobileMenuOpen(false);
                }}
              >
                <item.icon className="h-4 w-4 mr-2" />
                {item.title}
              </Button>
            ))}
            <Button variant="outline" className="w-full justify-start" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className={`${appPageBody} flex flex-col items-center gap-8 py-10 md:py-12`}>
        <div className="grid w-full max-w-7xl grid-cols-1 gap-6 md:grid-cols-2">
          {services.map((service) => {
            const enabled =
              service.id === "airport"
                ? serviceAvailability.airport
                : service.id === "outstation"
                ? serviceAvailability.cityToCity
                : service.id === "rent-car"
                ? serviceAvailability.rentACar
                : service.id === "trip"
                ? serviceAvailability.recreationalTrip
                : true;
            return (
            <div
              key={service.id}
              className={`flex min-w-0 flex-col overflow-hidden ${appCardSurface}`}
            >
              <img src={service.img} className="h-60 w-full object-cover" />
              <div className="flex flex-col gap-6 px-6 py-6">
                <div className="flex flex-col gap-1 w-full">
                  <div className="flex items-center justify-between w-full">
                    <span className="text-lg font-semibold text-foreground">{service.title}</span>
                    <IconButton size="sm" icon={<service.icon className="h-5 w-5" />} />
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{service.description}</p>
                  {!enabled && (
                    <p className="mt-2 inline-block text-xs font-semibold text-red-600">
                      Service temporarily unavailable
                    </p>
                  )}
                </div>
                <Button
                  className="h-9 w-full bg-[#f97015] text-white hover:bg-orange-600 disabled:bg-gray-300"
                  disabled={!enabled}
                  onClick={() => enabled && navigate(service.route)}
                >
                  {enabled ? service.buttonText : "Unavailable"}
                </Button>
              </div>
            </div>
          )})}
        </div>
      </main>
      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="mb-6 flex items-center gap-2">
                <img src="/LOGO.svg" alt="" className="h-9 w-auto opacity-95" aria-hidden />
                <span className="text-xl font-semibold">SkyMove Taxis</span>
              </div>
              <p className="max-w-xs text-sm text-gray-400">
                Airport transfers, city rides, rentals &amp; trips — all in one place.
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Useful Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Cars</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Account</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Sign In</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Register</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Partner</a></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;
