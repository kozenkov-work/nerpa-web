export default function Home(props) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      {homePaths.map((path) => <path key={path} d={path} />)}
    </svg>
  );
}
import { homePaths } from "./homePaths.js";

