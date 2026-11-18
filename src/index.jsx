import { render } from 'preact';
import { LocationProvider, Router, Route } from 'preact-iso';

import { Header } from './components/Header.jsx';
import { Home } from './pages/Home/index.jsx';
import { Project } from './pages/Project/index.jsx';
import { NotFound } from './pages/_404.jsx';
import { Notifications } from './shared/components/ui/Notification';
import './style.scss';

export function App() {
	return (
		<LocationProvider>
			<main>
				<Router>
					<Route path="/" component={Home} />
					<Route path="/project/:id" component={Project} />
					<Route default component={NotFound} />
				</Router>
				<Notifications />
			</main>
		</LocationProvider>
	);
}

render(<App />, document.getElementById('app'));
