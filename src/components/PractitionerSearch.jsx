import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, ClickAwayListener, Paper, Typography } from '@mui/material';
import SearchBar from './baseComponents/SearchBar.jsx';
import {
  MIN_EXAMPLE_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
  buildSearchIndexes,
  orderNameMatches,
  searchNamesAndTags,
  searchWorkExamples,
  splitHighlight,
} from '../util/practitionerSearch.js';

const WORK_EXAMPLE_DELAY_MS = 200;
const POPUP_ROWS_PER_GROUP = 3;

const emptyResults = { byName: [], byTag: [], byExample: [], didYouMean: '' };

const shuffle = items => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};

function Highlighted(props) {
  const { text, indices } = props;
  return splitHighlight(text, indices).map((part, index) =>
    part.highlighted ? (
      <Box key={index} component="mark" sx={{ bgcolor: '#FFF1A8', color: 'inherit', borderRadius: '2px' }}>
        {part.text}
      </Box>
    ) : (
      <span key={index}>{part.text}</span>
    )
  );
}

function PopupGroup(props) {
  const { title, total, matches, activeId, onSelect, describe } = props;
  if (matches.length === 0) return null;
  return (
    <Box component="li" sx={{ listStyle: 'none' }}>
      <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'primary.secondary', px: 1.25, pt: 1, pb: 0.25 }}>
        {title}
        {total > matches.length && (
          <Box component="span" sx={{ fontWeight: 400 }}>
            {` · showing ${matches.length} of ${total}, all are in the list below`}
          </Box>
        )}
      </Typography>
      <Box component="ul" sx={{ p: 0, m: 0 }}>
        {matches.map(match => {
          const { practitioner } = match;
          const isActive = practitioner.airtableRecId === activeId;
          return (
            <Box
              component="li"
              key={practitioner.airtableRecId}
              id={`practitioner-search-option-${practitioner.airtableRecId}`}
              role="option"
              aria-selected={isActive}
              onMouseDown={event => event.preventDefault()}
              onClick={() => onSelect(practitioner)}
              sx={{
                listStyle: 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 1.5,
                px: 1.25,
                py: 1,
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: 15,
                color: 'primary.main',
                bgcolor: isActive ? '#E1F5FE' : 'transparent',
                '&:hover': { bgcolor: '#E1F5FE' },
              }}
            >
              <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Highlighted text={practitioner.org || ''} indices={match.nameIndices} />
              </Box>
              <Box
                component="span"
                sx={{ fontSize: 13, color: 'primary.secondary', flexShrink: 0, maxWidth: '45%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {describe(match)}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export default function PractitionerSearch(props) {
  const { practitioners, onResultsChange } = props;
  const [term, setTerm] = useState('');
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [results, setResults] = useState(emptyResults);
  const [activeIndex, setActiveIndex] = useState(-1);
  const workExampleTimer = useRef(null);

  const indexes = useMemo(() => buildSearchIndexes(practitioners), [practitioners]);

  useEffect(() => {
    clearTimeout(workExampleTimer.current);
    const trimmedTerm = term.trim();

    if (trimmedTerm.length < MIN_SEARCH_LENGTH) {
      setResults(emptyResults);
      onResultsChange(null);
      return undefined;
    }

    const found = searchNamesAndTags(indexes, trimmedTerm);
    const byName = orderNameMatches(found.byName, trimmedTerm, shuffle);
    const byTag = shuffle(found.byTag);
    const { didYouMean } = found;
    setResults({ byName, byTag, byExample: [], didYouMean });
    onResultsChange([...byName, ...byTag]);
    setActiveIndex(-1);

    if (trimmedTerm.length < MIN_EXAMPLE_SEARCH_LENGTH) return undefined;

    workExampleTimer.current = setTimeout(() => {
      const alreadyFound = new Set([...byName, ...byTag].map(match => match.practitioner.airtableRecId));
      const byExample = shuffle(searchWorkExamples(indexes, trimmedTerm, alreadyFound));
      setResults({ byName, byTag, byExample, didYouMean });
      onResultsChange([...byName, ...byTag, ...byExample]);
    }, WORK_EXAMPLE_DELAY_MS);

    return () => clearTimeout(workExampleTimer.current);
  }, [term, indexes, onResultsChange]);

  const popupGroups = [
    { title: 'Name', total: results.byName.length, matches: results.byName.slice(0, POPUP_ROWS_PER_GROUP), describe: match => [match.practitioner.org_city, match.practitioner.location].filter(Boolean).join(', ') },
    { title: 'Services, hazards, states', total: results.byTag.length, matches: results.byTag.slice(0, POPUP_ROWS_PER_GROUP), describe: match => match.matchedValue },
    { title: 'Work examples', total: results.byExample.length, matches: results.byExample.slice(0, POPUP_ROWS_PER_GROUP), describe: () => 'in a project' },
  ];
  const popupOptions = popupGroups.flatMap(group => group.matches);
  const activeId = popupOptions[activeIndex]?.practitioner.airtableRecId;
  const hasSearch = term.trim().length >= MIN_SEARCH_LENGTH;

  const showOnlyPractitioner = practitioner => {
    clearTimeout(workExampleTimer.current);
    setIsPopupOpen(false);
    setActiveIndex(-1);
    onResultsChange(
      popupOptions.filter(match => match.practitioner.airtableRecId === practitioner.airtableRecId)
    );
  };

  const handleKeyDown = event => {
    if (event.key === 'Escape' || (event.key === 'Enter' && (!isPopupOpen || activeIndex < 0))) {
      setIsPopupOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (popupOptions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsPopupOpen(true);
      setActiveIndex(index => (index + 1) % popupOptions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(index => (index <= 0 ? popupOptions.length - 1 : index - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      showOnlyPractitioner(popupOptions[activeIndex].practitioner);
    }
  };

  return (
    <ClickAwayListener onClickAway={() => setIsPopupOpen(false)}>
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 584, mx: 'auto' }}>
        <SearchBar
          text="Name, service, hazard, state, or project"
          value={term}
          onChange={event => {
            setTerm(event.target.value);
            setIsPopupOpen(true);
          }}
          onFocus={() => setIsPopupOpen(true)}
          onKeyDown={handleKeyDown}
          inputProps={{
            role: 'combobox',
            'aria-expanded': isPopupOpen && hasSearch,
            'aria-controls': 'practitioner-search-popup',
            'aria-activedescendant': activeId ? `practitioner-search-option-${activeId}` : undefined,
            'aria-autocomplete': 'list',
          }}
          textSx={{
            width: '100%',
            minWidth: 0,
            height: '52px',
            bgcolor: 'primary.white',
            border: '1px solid #DFE1E5',
            borderRadius: '26px',
            fontSize: 16,
            '&:hover, &.Mui-focused': {
              boxShadow: '0 1px 6px rgba(32, 33, 36, 0.28)',
              borderColor: 'transparent',
            },
            '& input': {
              pl: 3,
              pt: 0,
            },
          }}
        />
        {isPopupOpen && hasSearch && (
          <Paper
            id="practitioner-search-popup"
            role="listbox"
            elevation={0}
            sx={{
              position: 'absolute',
              top: '58px',
              left: 0,
              right: 0,
              zIndex: 20,
              p: 0.75,
              border: '1px solid #E5E7EB',
              borderRadius: '16px',
              boxShadow: '0 4px 14px rgba(16, 24, 40, 0.12)',
              maxHeight: 420,
              overflowY: 'auto',
            }}
          >
            {popupOptions.length > 0 ? (
              <Box component="ul" sx={{ p: 0, m: 0 }}>
                {popupGroups.map(group => (
                  <PopupGroup key={group.title} {...group} activeId={activeId} onSelect={showOnlyPractitioner} />
                ))}
              </Box>
            ) : (
              <Typography sx={{ fontSize: 14, color: 'primary.secondary', px: 1.25, py: 1 }}>
                No matches
              </Typography>
            )}
          </Paper>
        )}
        {results.didYouMean && (
          <Typography sx={{ fontSize: 15, color: 'primary.main', mt: 1 }}>
            Did you mean{' '}
            <Box
              component="button"
              type="button"
              onClick={() => setTerm(results.didYouMean)}
              sx={{
                font: 'inherit',
                fontWeight: 700,
                color: 'primary.linkBlue',
                bgcolor: 'transparent',
                border: 0,
                p: 0,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              {results.didYouMean}
            </Box>
            ?
          </Typography>
        )}
      </Box>
    </ClickAwayListener>
  );
}
