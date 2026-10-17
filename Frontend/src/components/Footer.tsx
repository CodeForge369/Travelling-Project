import { Link } from "react-router-dom";
import { Mountain, Mail, MapPin, Phone, Globe, MessageCircle, Send } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-teal-400 to-emerald-600">
              <Mountain className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg font-bold">NepalYatra</span>
          </Link>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Your AI-powered travel planning companion for discovering the best of Nepal — from Himalayan treks to
            cultural pilgrimages.
          </p>
          <div className="mt-5 flex gap-3">
            {[Globe, MessageCircle, Send].map((Icon, i) => (
              <a
                key={i}
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-teal-600 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Explore</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link to="/destinations" className="hover:text-teal-400">Destinations</Link></li>
            <li><Link to="/packages" className="hover:text-teal-400">Travel Packages</Link></li>
            <li><Link to="/build-trip" className="hover:text-teal-400">Build My Trip</Link></li>
            <li><Link to="/recommendations" className="hover:text-teal-400">Recommendations</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Company</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link to="/profile" className="hover:text-teal-400">My Account</Link></li>
            <li><Link to="/register" className="hover:text-teal-400">Join NepalYatra</Link></li>
            <li><a href="#" className="hover:text-teal-400">Terms & Conditions</a></li>
            <li><a href="#" className="hover:text-teal-400">Privacy Policy</a></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" /> Thamel, Kathmandu, Nepal</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-teal-400" /> +977 1 4123456</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-teal-400" /> hello@nepalyatra.com</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} NepalYatra. All prices shown in Nepalese Rupees (NPR). All rights reserved.
      </div>
    </footer>
  );
}
