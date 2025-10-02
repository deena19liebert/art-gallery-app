import React, { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator } from 'primereact/paginator';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';
import { InputNumber } from 'primereact/inputnumber';
import { ProgressSpinner } from 'primereact/progressspinner';
import type { Artwork } from '../types/Artwork';
import { fetchArtworks } from '../services/artworkService';

const ArtGallery: React.FC = () => {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [selectedArtworks, setSelectedArtworks] = useState<Artwork[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectAllCount, setSelectAllCount] = useState(0);
  const [isSelecting, setIsSelecting] = useState(false);

  // store selected IDs across all pages
  const selectedIdsRef = useRef<Set<number>>(new Set());
  const overlayPanelRef = useRef<OverlayPanel>(null);
  const itemsPerPage = 12;

  // load artworks for current page
  const loadArtworks = async (page: number) => {
    setLoading(true);
    try {
      const response = await fetchArtworks(page + 1, itemsPerPage);
      setArtworks(response.data);
      setTotalRecords(response.pagination.total);
      
      // update the current page selected
      const currentPageSelected = response.data.filter(artwork => 
        selectedIdsRef.current.has(artwork.id)
      );
      setSelectedArtworks(currentPageSelected);
    } catch (error) {
      console.error('Error loading artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArtworks(currentPage);
  }, [currentPage]);

  // handle the row selected
  const onSelectionChange = (e: { value: Artwork[] }) => {
    const newSelection = e.value;
    setSelectedArtworks(newSelection);
    
    // update the master set of selected IDs
    const currentPageIds = artworks.map(a => a.id);
    
    // remove current page IDs from being selected
    currentPageIds.forEach(id => selectedIdsRef.current.delete(id));
    
    // add newly selected items
    newSelection.forEach(artwork => {
      selectedIdsRef.current.add(artwork.id);
    });
  };

  // handle page change
  const onPageChange = (e: { page: number }) => {
    setCurrentPage(e.page);
  };

  // dynamic selection
  const handleDynamicSelection = async () => {
    if (selectAllCount <= 0) return;

    const targetCount = selectAllCount;
    const currentCount = selectedIdsRef.current.size;

    setIsSelecting(true);

    try {
      if (targetCount < currentCount) {
        // deselect to target count
        const selectedArray = Array.from(selectedIdsRef.current);
        selectedIdsRef.current.clear();
        
        // keep only first targetCount items
        for (let i = 0; i < targetCount; i++) {
          selectedIdsRef.current.add(selectedArray[i]);
        }
      } else {
        // select up to target count
        let remainingToSelect = targetCount - currentCount;
        let page = 0;
        const totalPages = Math.ceil(totalRecords / itemsPerPage);

        while (remainingToSelect > 0 && page < totalPages) {
          // fetch the next page
          const response = await fetchArtworks(page + 1, itemsPerPage);
          
          // select the unselected items
          for (const artwork of response.data) {
            if (remainingToSelect <= 0) break;
            
            if (!selectedIdsRef.current.has(artwork.id)) {
              selectedIdsRef.current.add(artwork.id);
              remainingToSelect--;
            }
          }
          
          page++;
        }
      }

      // update the current page displayed
      const currentPageSelected = artworks.filter(artwork => 
        selectedIdsRef.current.has(artwork.id)
      );
      setSelectedArtworks(currentPageSelected);

    } catch (error) {
      console.error('Error during selection:', error);
    } finally {
      setIsSelecting(false);
      setSelectAllCount(0);
      overlayPanelRef.current?.hide();
    }
  };

  // selection header
  const selectionHeader = () => {
    return (
      <div className="flex align-items-center gap-2">
        <Button 
          icon="pi pi-chevron-down" 
          className="p-button-text p-button-sm"
          onClick={(e) => overlayPanelRef.current?.toggle(e)}
          disabled={isSelecting}
        />
        <span className="text-sm">
          {selectedIdsRef.current.size} selected
        </span>
      </div>
    );
  };

  const handleDeselectAll = () => {
    selectedIdsRef.current.clear();
    setSelectedArtworks([]);
    setSelectAllCount(0);
    overlayPanelRef.current?.hide();
  };

  // date display
  const dateBodyTemplate = (rowData: Artwork) => {
    return rowData.date_start ? rowData.date_start.toString() : 'Unknown';
  };

  // inscriptions display
  const inscriptionsBodyTemplate = (rowData: Artwork) => {
    return rowData.inscriptions ? 'Yes' : 'No';
  };

  if (loading && artworks.length === 0) {
    return (
      <div className="flex justify-content-center align-items-center min-h-screen">
        <ProgressSpinner />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-3">
      <div className="card shadow-2">
        <h2 className="text-center mb-4">Art Institute of Chicago Gallery</h2>
        
        <DataTable
          value={artworks}
          selection={selectedArtworks}
          onSelectionChange={onSelectionChange}
          dataKey="id"
          loading={loading}
          responsiveLayout="scroll"
          selectionMode="multiple"
          className="p-datatable-sm"
        >
          <Column 
            selectionMode="multiple" 
            header={selectionHeader}
            style={{ width: '3rem' }}
          />
          <Column field="title" header="Title" sortable style={{ minWidth: '200px' }} />
          <Column field="artist_display" header="Artist" sortable style={{ minWidth: '200px' }} />
          <Column field="place_of_origin" header="Origin" sortable style={{ minWidth: '150px' }} />
          <Column 
            field="date_start" 
            header="Date" 
            sortable 
            body={dateBodyTemplate}
            style={{ minWidth: '100px' }}
          />
          <Column 
            field="inscriptions" 
            header="Inscriptions" 
            body={inscriptionsBodyTemplate}
            style={{ minWidth: '100px' }}
          />
        </DataTable>

        <Paginator
          first={currentPage * itemsPerPage}
          rows={itemsPerPage}
          totalRecords={totalRecords}
          onPageChange={onPageChange}
          template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
          currentPageReportTemplate="Showing {first} to {last} of {totalRecords} artworks"
          className="mt-3"
        />

        {/* selection panel */}
        <OverlayPanel ref={overlayPanelRef} dismissable className="w-20rem">
          <div className="p-3">
            <div className="text-lg font-semibold mb-3 text-900">Select Items</div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-700">
                Number of items to select
              </label>
              <InputNumber
                value={selectAllCount}
                onValueChange={(e) => setSelectAllCount(e.value || 0)}
                min={0}
                max={totalRecords}
                showButtons
                buttonLayout="horizontal"
                incrementButtonIcon="pi pi-plus"
                decrementButtonIcon="pi pi-minus"
                className="w-full"
                inputClassName="w-full"
                disabled={isSelecting}
              />
              <div className="text-xs text-500 mt-2">
                Currently selected: <span className="font-semibold">{selectedIdsRef.current.size}</span> items
              </div>
            </div>

            <div className="flex gap-2">
              <Button 
                label={isSelecting ? "Selecting..." : "Apply"}
                icon="pi pi-check" 
                onClick={handleDynamicSelection}
                className="flex-1"
                disabled={!selectAllCount || isSelecting}
                loading={isSelecting}
              />
              <Button 
                label="Clear All" 
                icon="pi pi-trash" 
                onClick={handleDeselectAll}
                className="p-button-outlined flex-1"
                disabled={isSelecting}
              />
            </div>
          </div>
        </OverlayPanel>
      </div>
    </div>
  );
};

export default ArtGallery;