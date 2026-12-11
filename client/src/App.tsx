import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import LoginShenzhen from "./pages/LoginShenzhen";
import AuthVerify from "./pages/AuthVerify";
import UploadCard from "./pages/UploadCard";
// import ProfileSetup from "./pages/ProfileSetup";
import Dashboard from "./pages/Dashboard";
import Questionnaire from "./pages/Questionnaire";
import ShootYourShot from "./pages/ShootYourShot";
import PlayCupid from "./pages/PlayCupid";
import MatchResult from "./pages/MatchResult";
import Matches from "./pages/Matches";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCards from "./pages/admin/AdminCards";
import AdminReports from "./pages/admin/AdminReports";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminMatching from "./pages/admin/AdminMatching";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";
import Register from "./pages/Register";
import RegisterShenzhen from "./pages/RegisterShenzhen";
import Profile from "./pages/Profile";
import MatchPartnerProfile from "./pages/MatchPartnerProfile";
import Notifications from "./pages/Notifications";
import Memorial from "./pages/Memorial";

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={Home} />
      <Route path="/memorial" component={Memorial} />
      {/* 登录路由 */}
      <Route path="/login" component={Login} />
      <Route path="/login/shenzhen" component={LoginShenzhen} />
      {/* 注册路由 */}
      <Route path="/register" component={Register} />
      <Route path="/register/shenzhen" component={RegisterShenzhen} />
      <Route path="/auth/verify" component={AuthVerify} />

      {/* Onboarding */}
      <Route path="/onboarding/card" component={UploadCard} />
      <Route path="/onboarding/profile" component={Profile} />
      <Route path="/onboarding/questionnaire" component={Questionnaire} />

      {/* App */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/profile" component={Profile} />
      <Route path="/shoot" component={ShootYourShot} />
      <Route path="/cupid" component={PlayCupid} />
      <Route path="/match/:id" component={MatchResult} />
      <Route path="/match/:matchId/profile" component={MatchPartnerProfile} />
      <Route path="/matches" component={Matches} />
      <Route path="/notifications" component={Notifications} />

      {/* Admin */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/cards" component={AdminCards} />
      <Route path="/admin/reports" component={AdminReports} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/matching" component={AdminMatching} />
      <Route path="/admin/announcements" component={AdminAnnouncements} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
