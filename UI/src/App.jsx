import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Nav from "./components/Nav.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Explore from "./pages/Explore.jsx";
import ResortDetail from "./pages/ResortDetail.jsx";
import ForYou from "./pages/ForYou.jsx";
import Favorites from "./pages/Favorites.jsx";
import Trips from "./pages/Trips.jsx";
import Compare from "./pages/Compare.jsx";

function RequireUser({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <>
      {user && <Nav />}
      <main className="page">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
          <Route path="/" element={<RequireUser><Explore /></RequireUser>} />
          <Route path="/resorts/:resortId" element={<RequireUser><ResortDetail /></RequireUser>} />
          <Route path="/for-you" element={<RequireUser><ForYou /></RequireUser>} />
          <Route path="/favorites" element={<RequireUser><Favorites /></RequireUser>} />
          <Route path="/trips" element={<RequireUser><Trips /></RequireUser>} />
          <Route path="/compare" element={<RequireUser><Compare /></RequireUser>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
