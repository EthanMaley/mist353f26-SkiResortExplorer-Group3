import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useCollections } from "../collections.jsx";

export default function Nav() {
  const { user, logout } = useAuth();
  const { compareIds } = useCollections();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <span className="brand">⛷️ Ski Resort Explorer</span>
        <nav className="nav-links">
          <NavLink to="/" end>Explore</NavLink>
          <NavLink to="/for-you">For You</NavLink>
          <NavLink to="/favorites">Favorites</NavLink>
          <NavLink to="/trips">My Trips</NavLink>
          <NavLink to="/compare">
            Compare
            {compareIds.length > 0 && <span className="count">{compareIds.length}</span>}
          </NavLink>
        </nav>
        <div className="nav-user">
          <span className="muted">{user.UserFirstName}</span>
          <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
        </div>
      </div>
    </header>
  );
}
