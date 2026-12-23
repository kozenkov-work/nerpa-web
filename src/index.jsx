import { render } from 'preact';
import { LocationProvider, Router, Route, useRoute } from 'preact-iso';

import { Header } from './components/Header.jsx';
import { Home } from './pages/Home/index.jsx';
import { CourseDetail, LessonPage } from './pages/Home/Courses.jsx';
import { BlocksEditor } from './pages/BlocksEditor/index.jsx';
import { PythonEditor } from './pages/PythonEditor/index.jsx';
import projectsModel from "./models/ProjectsModel.js";
import { BLOCKS_CODE, PYTHON_CODE } from './core/consts/projectTypes.js';
import { NotFound } from './pages/_404.jsx';
import { Notifications } from './shared/components/ui/Notification';
import './style.scss';

function ProjectEditor() {
	const { params } = useRoute();
	const project = projectsModel.projects.value.find((item) => item.id === params.id);
	if (project?.type === PYTHON_CODE) return <PythonEditor key={project.id} project={project} />;
	if (project?.type === BLOCKS_CODE) return <BlocksEditor />;
	return <div className="project missing">{project ? "Редактор недоступен" : "Проект не найден"}</div>;
}

export function App() {
	return (
		<LocationProvider>
			<main>
				<Router>
					<Route path="/" component={Home} />
					<Route path="/course/:course" component={CourseDetail} />
					<Route path="/lesson/:course/:lesson/:id" component={LessonPage} />
					<Route path="/project/:id" component={ProjectEditor} />
					<Route default component={NotFound} />
				</Router>
				<Notifications />
			</main>
		</LocationProvider>
	);
}

render(<App />, document.getElementById('app'));
