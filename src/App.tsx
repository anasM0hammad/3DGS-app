import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { UploadScreen } from './screens/UploadScreen';
import { ProcessingScreen } from './screens/ProcessingScreen';
import { EditorScreen } from './screens/EditorScreen';
import { ViewerScreen } from './screens/ViewerScreen';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<UploadScreen />} />
        <Route path="/processing" element={<ProcessingScreen />} />
        <Route path="/editor" element={<EditorScreen />} />
        <Route path="/viewer" element={<ViewerScreen />} />
      </Routes>
    </Router>
  );
}

export default App;
